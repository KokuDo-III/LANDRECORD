<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use App\Models\Property;
use App\Models\Mutation;
use App\Models\TaxPayment;
use App\Models\Dispute;
use App\Models\Document;
use App\Models\Auction;
use App\Models\AuditLog;
use App\Models\User;
use App\Models\PlatformSetting;
use App\Models\InviteCode;
use App\Models\PropertyHistory;
use App\Models\MutationEvent;
use App\Models\FraudEvent;
use App\Models\UserActivity;
use App\Models\NotificationHistory;
use App\Models\FieldVisitNote;
use App\Models\SearchLog;
use App\Models\ErrorLog;

class ApiController extends Controller
{
    public function citizenDashboard(Request $request)
    {
        $user = $request->user();
        $data = \Cache::remember('citizen_dashboard_' . $user->id, 60, function () use ($user) {
            $stats = \DB::selectOne("
                SELECT
                    (SELECT COUNT(*) FROM properties WHERE user_id = :uid1) AS total_props,
                    (SELECT COALESCE(SUM(amount),0) FROM tax_payments WHERE user_id = :uid2 AND paid_at IS NULL) AS tax_due,
                    (SELECT COUNT(*) FROM tax_payments WHERE user_id = :uid3 AND paid_at IS NULL) AS tax_count,
                    (SELECT COUNT(*) FROM disputes WHERE user_id = :uid4 AND status IN ('Open','In Progress')) AS open_disputes
            ", ['uid1' => $user->id, 'uid2' => $user->id, 'uid3' => $user->id, 'uid4' => $user->id]);

            $mutations = \DB::select("
                SELECT m.id, m.stage, m.filed_at, p.address
                FROM mutations m
                LEFT JOIN properties p ON p.id = m.property_id
                WHERE m.from_user_id = :uid1 OR m.to_user_id = :uid2
                ORDER BY m.filed_at DESC LIMIT 5
            ", ['uid1' => $user->id, 'uid2' => $user->id]);

            return [
                'stats' => [
                    ['label' => 'Total Properties', 'value' => (int) $stats->total_props],
                    ['label' => 'Open Disputes',    'value' => (int) $stats->open_disputes],
                    ['label' => 'Tax Due',          'value' => '₹' . number_format($stats->tax_due)],
                ],
                'activity' => array_map(fn($m) => [
                    'id'       => $m->id,
                    'title'    => 'Mutation ' . $m->stage,
                    'property' => $m->address ?? '—',
                    'date'     => \Carbon\Carbon::parse($m->filed_at)->diffForHumans(),
                ], $mutations),
                'taxDueAmount'   => (float) $stats->tax_due,
                'unpaidTaxCount' => (int) $stats->tax_count,
                'sparks' => ['properties' => [], 'disputes' => [], 'tax' => []],
            ];
        });
        return response()->json($data);
    }

    public function properties(Request $request)
    {
        $user = auth('sanctum')->user();

        if (!$user) {
            if (!PlatformSetting::flag('public_search', false)) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
            return Property::where('status', 'clear')
                ->select(['id', 'uid', 'address', 'zone', 'area_sqft', 'land_use', 'estimated_value', 'status'])
                ->get();
        }

        if ($user->role === 'citizen') {
            return Property::where('user_id', $user->id)->get();
        }
        return Property::all();
    }

    public function publicSearch(Request $request)
    {
        $q = trim($request->query('q', ''));
        if (strlen($q) < 2) {
            return response()->json(['properties' => []]);
        }
        $properties = Property::where('status', 'clear')
            ->where(function ($query) use ($q) {
                $query->where('uid',     'like', "%{$q}%")
                      ->orWhere('address', 'like', "%{$q}%")
                      ->orWhereHas('user', fn($u) => $u->where('name', 'like', "%{$q}%"));
            })
            ->select(['id', 'uid', 'address', 'zone', 'area_sqft', 'land_use', 'estimated_value', 'status'])
            ->limit(20)
            ->get();

        SearchLog::record(auth('sanctum')->id(), $q, $properties->count());

        return response()->json(['properties' => $properties]);
    }

    public function propertyDetail($id)
    {
        $property = Property::with('user')->findOrFail($id);
        $documents = Document::where('property_id', $id)->get()->map(function($d) {
            return [
                'id'     => $d->id,
                'name'   => $d->name,
                'size'   => $d->file_size ?? '—',
                'date'   => $d->created_at ? $d->created_at->format('d M Y') : '—',
                'status' => $d->status ?? 'verified',
            ];
        });
        $taxPayments = TaxPayment::where('property_id', $id)->orderBy('fiscal_year')->get()->map(function($t) {
            return [
                'year'   => $t->fiscal_year,
                'amount' => number_format($t->amount),
                'status' => $t->paid_at ? 'paid' : 'due',
            ];
        });
        $owners = Mutation::where('property_id', $id)
            ->where('stage', 'Approved')
            ->with('toUser', 'fromUser')
            ->get()
            ->map(function($m, $i) {
                return [
                    'name'    => $m->toUser->name ?? '—',
                    'type'    => 'Transfer · MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                    'date'    => $m->completed_at ? $m->completed_at->format('d M Y') : '—',
                    'current' => false,
                ];
            });

        $currentOwner = [[
            'name'    => $property->user->name ?? '—',
            'type'    => 'Current owner',
            'date'    => $property->created_at ? $property->created_at->format('d M Y') : '—',
            'current' => true,
        ]];

        return response()->json([
            'property'    => $property,
            'documents'   => $documents,
            'taxPayments' => $taxPayments,
            'owners'      => array_merge($currentOwner, $owners->toArray()),
        ]);
    }

    public function submitMutation(Request $request)
    {
        $data = $request->validate([
            'property_id' => 'required|exists:properties,id',
            'to_user_email' => 'required|email|exists:users,email',
            'reason' => 'required|string',
        ]);
        
        $toUser = User::where('email', $data['to_user_email'])->first();
        
        $mutation = Mutation::create([
            'property_id' => $data['property_id'],
            'from_user_id' => $request->user()->id,
            'to_user_id' => $toUser->id,
            'stage' => 'Pending Review',
            'priority' => 'medium',
            'filed_at' => now(),
        ]);
        
        return response()->json(['success' => true, 'mutation' => $mutation]);
    }

    public function marketplace(Request $request)
    {
        $data = \Cache::remember('marketplace', 60, function () {
        $listings = Property::with('user')
            ->whereRaw('for_sale = true')
            ->whereIn('status', ['clear', 'Active'])
            ->latest()
            ->get()
            ->map(function ($p) {
                return [
                    'id'            => $p->id,
                    'uid'           => $p->uid,
                    'address'       => $p->address,
                    'city'          => $p->city,
                    'zone'          => $p->zone,
                    'area_sqft'     => $p->area_sqft,
                    'land_use'      => $p->land_use,
                    'asking_price'  => (float) $p->asking_price,
                    'estimated_value'=> (float) $p->estimated_value,
                    'sale_note'     => $p->sale_note,
                    'owner'         => $p->user->name ?? '—',
                    'listed_at'     => $p->updated_at->format('d M Y'),
                ];
            });
        return ['listings' => $listings];
        });
        return response()->json($data);
    }

    public function toggleListing(Request $request, $id)
    {
        $user     = $request->user();
        $property = Property::where('id', $id)->where('user_id', $user->id)->firstOrFail();

        $data = $request->validate([
            'for_sale' => 'required|boolean',
            'sale_note' => 'nullable|string|max:500',
        ]);

        if ($data['for_sale']) {
            if ($property->status !== 'clear') {
                return response()->json(['message' => 'Only verified properties can be listed for sale.'], 422);
            }

            if (empty($property->estimated_value) || $property->estimated_value <= 0) {
                return response()->json(['message' => 'Property has no officer-assessed value. Cannot list for sale.'], 422);
            }

            $hasDispute = Dispute::where('property_id', $property->id)
                ->whereIn('status', ['Open', 'In Progress'])
                ->exists();
            if ($hasDispute) {
                return response()->json(['message' => 'Cannot list a property with an active dispute.'], 422);
            }

            $hasMutation = Mutation::where('property_id', $property->id)
                ->whereNotIn('stage', ['Approved', 'Rejected'])
                ->exists();
            if ($hasMutation) {
                return response()->json(['message' => 'Cannot list a property with a pending ownership mutation.'], 422);
            }
        }

        $property->update([
            'for_sale'     => (bool) $data['for_sale'],
            'asking_price' => $data['for_sale'] ? $property->estimated_value : null,
            'sale_note'    => $data['for_sale'] ? ($data['sale_note'] ?? null) : null,
        ]);

        return response()->json(['success' => true, 'for_sale' => $property->for_sale, 'asking_price' => $property->asking_price]);
    }

    public function citizenTaxes(Request $request)
    {
        $user = $request->user();
        $data = \Cache::remember('citizen_taxes_' . $user->id, 60, function () use ($user) {
        $all = TaxPayment::where('user_id', $user->id)
            ->with('property')
            ->orderByRaw("paid_at IS NOT NULL, fiscal_year DESC")
            ->get()
            ->map(function ($t) {
                return [
                    'id'            => $t->id,
                    'amount'        => (float) $t->amount,
                    'fiscal_year'   => $t->fiscal_year,
                    'paid_at'       => $t->paid_at ? $t->paid_at->format('d M Y') : null,
                    'receipt_number'=> $t->receipt_number,
                    'status'        => $t->paid_at ? 'paid' : 'due',
                    'property'      => $t->property ? ['id' => $t->property->id, 'uid' => $t->property->uid, 'address' => $t->property->address] : null,
                ];
            });
        return [
            'payments' => $all,
            'totalDue' => $all->where('status', 'due')->sum('amount'),
            'dueCount' => $all->where('status', 'due')->count(),
        ];
        });
        return response()->json($data);
    }

    public function payTax(Request $request, $id)
    {
        $user = $request->user();
        $tax = TaxPayment::where('id', $id)->where('user_id', $user->id)->firstOrFail();
        if ($tax->paid_at) {
            return response()->json(['message' => 'Already paid'], 422);
        }
        $tax->update([
            'paid_at' => now(),
            'receipt_number' => 'RCPT-' . strtoupper(substr(md5($id . now()), 0, 8)),
        ]);
        return response()->json([
            'success'        => true,
            'receipt_number' => $tax->receipt_number,
            'paid_at'        => now()->format('d M Y'),
        ]);
    }

    public function createOrder(Request $request)
    {
        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'tax_payment_id' => 'required|integer|exists:tax_payments,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Missing fields or invalid tax payment id',
                'errors' => $validator->errors()
            ], 400);
        }

        $taxPayment = TaxPayment::where('id', $request->input('tax_payment_id'))
            ->where('user_id', $request->user()->id)
            ->first();

        if (!$taxPayment) {
            return response()->json(['message' => 'Tax payment not found'], 404);
        }

        if ($taxPayment->paid_at) {
            return response()->json(['message' => 'Already paid'], 422);
        }

        $amountInPaise = (int) ($taxPayment->amount * 100);

        if ($amountInPaise < 100) {
            return response()->json(['message' => 'Amount must be at least 100 paise (1 INR)'], 400);
        }

        try {
            $keyId = env('RAZORPAY_KEY_ID');
            $keySecret = env('RAZORPAY_KEY_SECRET');

            if (empty($keyId) || empty($keySecret)) {
                return response()->json(['message' => 'Razorpay credentials not configured'], 401);
            }

            $api = app(\Razorpay\Api\Api::class);
            $order = $api->order->create([
                'receipt'  => 'tax_pay_' . $taxPayment->id,
                'amount'   => $amountInPaise,
                'currency' => 'INR',
            ]);

            return response()->json([
                'order_id' => $order['id'],
                'amount'   => $order['amount'],
                'currency' => $order['currency'],
            ]);
        } catch (\Razorpay\Api\Errors\SignatureVerificationError $e) {
            return response()->json(['message' => 'Razorpay API error: ' . $e->getMessage()], 400);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Razorpay Order Creation Failed: ' . $e->getMessage());
            return response()->json(['message' => 'Razorpay API error: ' . $e->getMessage()], 500);
        }
    }

    public function verifyPayment(Request $request)
    {
        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'razorpay_payment_id' => 'required|string',
            'razorpay_order_id'   => 'required|string',
            'razorpay_signature'  => 'required|string',
            'tax_payment_id'      => 'required|integer|exists:tax_payments,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Missing fields or invalid tax payment id',
                'errors' => $validator->errors()
            ], 400);
        }

        $keySecret = env('RAZORPAY_KEY_SECRET');
        if (empty($keySecret)) {
            return response()->json(['message' => 'Razorpay credentials not configured'], 401);
        }

        $generatedSignature = hash_hmac(
            'sha256',
            $request->input('razorpay_order_id') . '|' . $request->input('razorpay_payment_id'),
            $keySecret
        );

        if (!hash_equals($generatedSignature, $request->input('razorpay_signature'))) {
            return response()->json(['message' => 'Signature mismatch'], 400);
        }

        $tax = TaxPayment::where('id', $request->input('tax_payment_id'))
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        if ($tax->paid_at) {
            return response()->json(['message' => 'Already paid'], 422);
        }

        $tax->update([
            'paid_at' => now(),
            'receipt_number' => 'RCPT-' . strtoupper(substr(md5($tax->id . now()), 0, 8)),
        ]);

        \App\Models\AuditLog::log([
            'user_id'    => $request->user()->id,
            'action'     => 'tax_paid',
            'details'    => "Tax payment for FY {$tax->fiscal_year} (ID: {$tax->id}) paid via Razorpay",
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'success'        => true,
            'receipt_number' => $tax->receipt_number,
            'paid_at'        => now()->format('d M Y'),
        ]);
    }


    public function citizenMutations(Request $request)
    {
        $user = $request->user();
        $data = \Cache::remember('citizen_mutations_' . $user->id, 30, function () use ($user) {
        $mutations = Mutation::with('property', 'fromUser', 'toUser')
            ->where(function($q) use ($user) {
                $q->where('from_user_id', $user->id)
                  ->orWhere('to_user_id', $user->id);
            })
            ->latest('filed_at')
            ->get()
            ->map(function ($m) {
                $stageMap = [
                    'Pending Review'        => 'submitted',
                    'Document Verification' => 'doc',
                    'Field Inspection'      => 'field',
                    'Legal Review'          => 'legal',
                    'Senior Review'         => 'senior',
                    'Approved'              => 'approved',
                    'Rejected'              => 'rejected',
                ];
                $progression = ['Pending Review','Document Verification','Field Inspection','Legal Review','Senior Review','Approved'];
                $currentIdx  = array_search($m->stage, $progression);
                return [
                    'id'        => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                    'mutId'     => $m->id,
                    'property'  => ['uid' => $m->property->uid, 'address' => $m->property->address],
                    'from'      => $m->fromUser->name ?? '—',
                    'to'        => $m->toUser->name ?? '—',
                    'stage'     => $stageMap[$m->stage] ?? 'submitted',
                    'rawStage'  => $m->stage,
                    'filed_at'  => $m->filed_at->format('d M Y'),
                    'days'      => (int) $m->filed_at->diffInDays(now()),
                    'completed' => $m->completed_at ? $m->completed_at->format('d M Y') : null,
                    'progress'  => $currentIdx !== false ? round(($currentIdx / (count($progression) - 1)) * 100) : ($m->stage === 'Rejected' ? 0 : 100),
                ];
            });
        return ['mutations' => $mutations];
        });
        return response()->json($data);
    }

    public function citizenDocuments(Request $request)
    {
        $user = $request->user();
        $data = \Cache::remember('citizen_documents_' . $user->id, 60, function () use ($user) {
        $propertyIds = Property::where('user_id', $user->id)->pluck('id');
        $documents = Document::whereIn('property_id', $propertyIds)
            ->with('property')
            ->latest()
            ->get()
            ->map(function ($d) {
                return [
                    'id'       => $d->id,
                    'name'     => $d->name,
                    'type'     => $d->type,
                    'status'   => $d->status,
                    'size'     => $d->size,
                    'property' => $d->property ? ['uid' => $d->property->uid, 'address' => $d->property->address] : null,
                    'date'     => $d->created_at->format('d M Y'),
                ];
            });
        return ['documents' => $documents];
        });
        return response()->json($data);
    }

    public function citizenReceipts(Request $request)
    {
        $user = $request->user();
        $data = \Cache::remember('citizen_receipts_' . $user->id, 60, function () use ($user) {
        $payments = TaxPayment::where('user_id', $user->id)
            ->with('property')
            ->orderByRaw("fiscal_year DESC, paid_at DESC")
            ->get()
            ->map(function ($t) {
                return [
                    'id'            => $t->id,
                    'amount'        => (float) $t->amount,
                    'fiscal_year'   => $t->fiscal_year,
                    'paid_at'       => $t->paid_at ? $t->paid_at->format('d M Y') : null,
                    'receipt_number'=> $t->receipt_number,
                    'status'        => $t->paid_at ? 'paid' : 'due',
                    'property'      => $t->property ? ['uid' => $t->property->uid, 'address' => $t->property->address] : null,
                ];
            });
        $totalPaid = $payments->where('status', 'paid')->sum('amount');
        $totalDue  = $payments->where('status', 'due')->sum('amount');
        return [
            'payments'  => $payments,
            'totalPaid' => $totalPaid,
            'totalDue'  => $totalDue,
        ];
        });
        return response()->json($data);
    }

    public function citizenDisputes(Request $request)
    {
        $user = $request->user();
        $disputes = Dispute::where('user_id', $user->id)
            ->with('property')
            ->latest('filed_at')
            ->get()
            ->map(function ($d) {
                return [
                    'id'          => $d->id,
                    'type'        => $d->type,
                    'status'      => $d->status,
                    'description' => $d->description,
                    'filed_at'    => $d->filed_at->format('d M Y'),
                    'resolved_at' => $d->resolved_at ? $d->resolved_at->format('d M Y') : null,
                    'property'    => $d->property ? ['uid' => $d->property->uid, 'address' => $d->property->address] : null,
                ];
            });
        $counts = [
            'open'        => $disputes->where('status', 'Open')->count(),
            'in_progress' => $disputes->where('status', 'In Progress')->count(),
            'resolved'    => $disputes->where('status', 'Resolved')->count(),
        ];
        return response()->json(['disputes' => $disputes, 'counts' => $counts]);
    }

    public function uploadDisputeDocument(Request $request, $id)
    {
        $user    = $request->user();
        $dispute = Dispute::where('id', $id)->where('user_id', $user->id)->firstOrFail();

        $request->validate([
            'file' => 'required|file|max:10240|mimes:pdf,jpg,jpeg,png',
            'name' => 'nullable|string|max:255',
        ]);

        $file = $request->file('file');
        $path = $file->store('dispute-docs', 'public');

        $document = Document::create([
            'dispute_id'  => $dispute->id,
            'property_id' => $dispute->property_id,
            'name'        => $request->input('name') ?: $file->getClientOriginalName(),
            'file_path'   => $path,
            'size'        => $file->getSize(),
            'type'        => 'Dispute Evidence',
            'status'      => 'Pending',
        ]);

        return response()->json(['success' => true, 'document_id' => $document->id]);
    }

    public function citizenFileDispute(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'property_id' => 'required|exists:properties,id',
            'type'        => 'required|in:Ownership,Boundary,Tax',
            'description' => 'required|string|min:10',
        ]);
        $dispute = Dispute::create([
            'property_id' => $data['property_id'],
            'user_id'     => $user->id,
            'type'        => $data['type'],
            'description' => $data['description'],
            'status'      => 'Open',
            'filed_at'    => now(),
        ]);
        return response()->json(['success' => true, 'dispute' => $dispute]);
    }


    public function officerDashboard(Request $request)
    {
        $all        = Mutation::with('property', 'fromUser')->get();
        $open       = $all->whereNotIn('stage', ['Approved', 'Rejected']);
        $breaches   = $open->filter(fn($m) => $m->filed_at->diffInDays(now()) > 14);
        $resolved   = $all->whereIn('stage', ['Approved', 'Rejected'])->sortByDesc('updated_at')->take(5);
        $priority   = $open->sortByDesc(fn($m) => $m->priority === 'high' ? 1 : 0)->take(5);

        $stageCounts = $open->groupBy('stage')->map->count();

        return response()->json([
            'kpis' => [
                ['label' => 'Open mutations',      'value' => $open->count()],
                ['label' => 'SLA breaches (>14d)', 'value' => $breaches->count()],
                ['label' => 'Approved total',      'value' => $all->where('stage','Approved')->count()],
                ['label' => 'Rejected total',      'value' => $all->where('stage','Rejected')->count()],
            ],
            'stageCounts' => $stageCounts,
            'priorityQueue' => $priority->values()->map(fn($m) => [
                'id'       => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                'mutId'    => $m->id,
                'uid'      => $m->property->uid,
                'address'  => $m->property->address,
                'owner'    => $m->fromUser ? $m->fromUser->name : '—',
                'stage'    => $m->stage,
                'days'     => (int) $m->filed_at->diffInDays(now()),
                'priority' => $m->priority,
                'value'    => '₹' . number_format($m->property->estimated_value),
            ]),
            'recentResolved' => $resolved->values()->map(fn($m) => [
                'id'       => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                'uid'      => $m->property->uid,
                'owner'    => $m->fromUser ? $m->fromUser->name : '—',
                'stage'    => $m->stage,
                'updated'  => $m->updated_at->diffForHumans(),
            ]),
        ]);
    }

    public function officerBadges(Request $request)
    {
        $mutationsCount      = Mutation::whereNotIn('stage', ['Approved', 'Rejected'])->count();
        $disputesCount       = Dispute::whereIn('status', ['Open', 'In Progress'])->count();
        $registrationsCount  = Property::where('status', 'pending_verification')->count();

        $fraudCount = 0;
        $fraudResponse = $this->officerFraud($request);
        if ($fraudResponse->getStatusCode() === 200) {
            $data = json_decode($fraudResponse->getContent(), true);
            if (isset($data['flags'])) {
                $fraudCount = count($data['flags']);
            }
        }

        return response()->json([
            'mutations'     => $mutationsCount,
            'disputes'      => $disputesCount,
            'fraud'         => $fraudCount,
            'registrations' => $registrationsCount,
        ]);
    }

    public function officerFraud(Request $request)
    {
        if (!PlatformSetting::flag('fraud_detection', true)) {
            return response()->json(['message' => 'Fraud detection module is disabled.'], 403);
        }

        // Build fraud signals from multiple sources
        $flags = collect();

        // 1. Mutations pending > 30 days (stale/abandoned)
        Mutation::with('property', 'fromUser')
            ->whereNotIn('stage', ['Approved', 'Rejected'])
            ->get()
            ->filter(fn($m) => $m->filed_at->diffInDays(now()) > 30)
            ->each(function($m) use (&$flags) {
                $flags->push([
                    'id'       => 'FRD-MUT-' . $m->id,
                    'mutId'    => $m->id,
                    'uid'      => $m->property->uid ?? '—',
                    'address'  => $m->property->address ?? '—',
                    'rule'     => 'Stale mutation (>30 days)',
                    'detail'   => "Mutation pending for {$m->filed_at->diffInDays(now())} days in stage: {$m->stage}",
                    'sev'      => 'high',
                    'type'     => 'Stale Mutation',
                    'date'     => $m->filed_at->format('d M Y'),
                    'days'     => (int) $m->filed_at->diffInDays(now()),
                    'owner'    => $m->fromUser->name ?? '—',
                    'status'   => 'open',
                ]);
            });

        // 2. High-priority mutations
        Mutation::with('property', 'fromUser')
            ->where('priority', 'high')
            ->whereNotIn('stage', ['Approved', 'Rejected'])
            ->latest('filed_at')
            ->take(10)
            ->get()
            ->each(function($m) use (&$flags) {
                $flags->push([
                    'id'      => 'FRD-PRI-' . $m->id,
                    'mutId'   => $m->id,
                    'uid'     => $m->property->uid ?? '—',
                    'address' => $m->property->address ?? '—',
                    'rule'    => 'High-priority transfer flagged',
                    'detail'  => "High-value transfer on {$m->property->uid} — requires manual verification",
                    'sev'     => 'medium',
                    'type'    => 'Priority Flag',
                    'date'    => $m->filed_at->format('d M Y'),
                    'days'    => (int) $m->filed_at->diffInDays(now()),
                    'owner'   => $m->fromUser->name ?? '—',
                    'status'  => 'open',
                ]);
            });

        // 3. Properties with multiple mutations (rapid transfers)
        $rapidTransfers = Mutation::select('property_id', \DB::raw('count(*) as cnt'))
            ->groupBy('property_id')
            ->havingRaw('count(*) > 1')
            ->with('property')
            ->get();

        $rapidTransfers->each(function($m) use (&$flags) {
            $flags->push([
                'id'      => 'FRD-RPD-' . $m->property_id,
                'mutId'   => null,
                'uid'     => $m->property->uid ?? '—',
                'address' => $m->property->address ?? '—',
                'rule'    => 'Rapid successive transfers',
                'detail'  => "{$m->cnt} ownership transfers on same property — possible flipping",
                'sev'     => $m->cnt > 3 ? 'high' : 'medium',
                'type'    => 'Rapid Transfer',
                'date'    => now()->format('d M Y'),
                'days'    => 0,
                'owner'   => '—',
                'status'  => 'open',
            ]);
        });

        // 4. Properties under dispute AND active mutation
        $disputedWithMutation = Dispute::whereIn('status', ['Open','In Progress'])
            ->pluck('property_id');
        Mutation::with('property', 'fromUser')
            ->whereIn('property_id', $disputedWithMutation)
            ->whereNotIn('stage', ['Approved','Rejected'])
            ->get()
            ->each(function($m) use (&$flags) {
                $flags->push([
                    'id'      => 'FRD-DSP-' . $m->id,
                    'mutId'   => $m->id,
                    'uid'     => $m->property->uid ?? '—',
                    'address' => $m->property->address ?? '—',
                    'rule'    => 'Mutation on disputed property',
                    'detail'  => "Active mutation attempted while property has an open dispute",
                    'sev'     => 'high',
                    'type'    => 'Dispute Conflict',
                    'date'    => $m->filed_at->format('d M Y'),
                    'days'    => (int) $m->filed_at->diffInDays(now()),
                    'owner'   => $m->fromUser->name ?? '—',
                    'status'  => 'open',
                ]);
            });

        $raw       = PlatformSetting::where('key', 'dismissed_fraud_flags')->value('value');
        $dismissed = $raw ? json_decode($raw, true) : [];
        $sorted = $flags
            ->filter(fn($f) => !in_array($f['id'], $dismissed))
            ->sortByDesc(fn($f) => $f['sev'] === 'high' ? 2 : ($f['sev'] === 'medium' ? 1 : 0))
            ->values();

        return response()->json([
            'flags'  => $sorted,
            'stats'  => [
                'total'  => $sorted->count(),
                'high'   => $sorted->where('sev','high')->count(),
                'medium' => $sorted->where('sev','medium')->count(),
                'low'    => $sorted->where('sev','low')->count(),
            ],
        ]);
    }

    public function dismissFraudFlag(Request $request, $id)
    {
        $raw       = PlatformSetting::where('key', 'dismissed_fraud_flags')->value('value');
        $dismissed = $raw ? json_decode($raw, true) : [];
        if (!in_array($id, $dismissed)) {
            $dismissed[] = $id;
            PlatformSetting::updateOrCreate(
                ['key' => 'dismissed_fraud_flags'],
                ['value' => json_encode($dismissed)]
            );
        }
        return response()->json(['success' => true]);
    }

    public function officerDisputes(Request $request)
    {
        $disputes = Dispute::with(['property', 'user'])->latest('filed_at')->get();
        return response()->json($disputes->map(function($d) {
            return [
                'id'          => $d->id,
                'dispId'      => 'DIS-' . str_pad($d->id, 5, '0', STR_PAD_LEFT),
                'type'        => $d->type,
                'description' => $d->description,
                'status'      => strtolower(str_replace(' ', '_', $d->status)),
                'rawStatus'   => $d->status,
                'uid'         => $d->property->uid ?? '—',
                'address'     => $d->property->address ?? '—',
                'filer'       => $d->user->name ?? '—',
                'filed'       => $d->filed_at ? \Carbon\Carbon::parse($d->filed_at)->format('d M Y') : '—',
                'days'        => $d->filed_at ? (int) \Carbon\Carbon::parse($d->filed_at)->diffInDays(now()) : 0,
            ];
        }));
    }

    public function updateDispute(Request $request, $id)
    {
        $dispute = Dispute::findOrFail($id);
        $status  = $request->input('status');
        $allowed = ['Open', 'In Progress', 'Resolved'];
        if (in_array($status, $allowed)) {
            $dispute->status      = $status;
            $dispute->resolved_at = $status === 'Resolved' ? now() : null;
            $dispute->save();
            AuditLog::log([
                'user_id'    => $request->user()->id,
                'action'     => 'dispute_updated',
                'details'    => "DIS-" . str_pad($dispute->id, 5, '0', STR_PAD_LEFT) . " status set to {$status}",
                'ip_address' => $request->ip(),
            ]);
        }
        return response()->json(['success' => true, 'status' => $dispute->status]);
    }

    public function officerMutations(Request $request)
    {
        $query = Mutation::with('property', 'fromUser', 'toUser');
        if ($request->has('stage') && $request->stage != 'All') {
            $query->where('stage', $request->stage);
        }
        $mutations = $query->with('documents')->latest('filed_at')->get();
        return $mutations->map(function($m) {
            $stageMap = [
                'Pending Review'        => 'submitted',
                'Document Verification' => 'doc',
                'Field Inspection'      => 'field',
                'Legal Review'          => 'legal',
                'Senior Review'         => 'senior',
                'Approved'              => 'approved',
                'Rejected'              => 'rejected',
            ];
            $stage = $stageMap[$m->stage] ?? 'submitted';
            return [
                'n'        => $m->id,
                'id'       => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                'mutId'    => $m->id,
                'uid'      => $m->property->uid,
                'owner'    => $m->fromUser ? $m->fromUser->name : '—',
                'ownerEmail' => $m->fromUser ? $m->fromUser->email : '—',
                'to'       => $m->toUser ? $m->toUser->name : '—',
                'address'  => $m->property->address,
                'stage'    => $stage,
                'rawStage' => $m->stage,
                'filed'    => $m->filed_at->format('d M Y'),
                'days'     => (int) $m->filed_at->diffInDays(now()),
                'value'    => '₹' . number_format($m->property->estimated_value),
                'priority' => $m->priority,
                'documents'=> $m->documents->map(fn($d) => [
                    'id'     => $d->id,
                    'name'   => $d->name,
                    'type'   => $d->type,
                    'size'   => $d->size,
                    'status' => $d->status,
                ]),
            ];
        });
    }

    public function adminAnalytics(Request $request)
    {
        $period = $request->get('period', 'YTD');

        $startDate = match($period) {
            '7D'  => now()->subDays(7)->startOfDay(),
            '30D' => now()->subDays(30)->startOfDay(),
            'QTD' => now()->startOfQuarter(),
            'YTD' => now()->startOfYear(),
            default => null, // ALL — no date filter
        };

        $totalProperties  = Property::count();
        $pendingMutations = Mutation::whereNotIn('stage', ['Approved', 'Rejected'])->count();

        $totalRevenue = TaxPayment::whereNotNull('paid_at')
            ->when($startDate, fn($q) => $q->where('paid_at', '>=', $startDate))
            ->sum('amount');

        $zoneRevenue = \DB::table('tax_payments')
            ->join('properties', 'tax_payments.property_id', '=', 'properties.id')
            ->whereNotNull('tax_payments.paid_at')
            ->when($startDate, fn($q) => $q->where('tax_payments.paid_at', '>=', $startDate))
            ->select('properties.zone', \DB::raw('SUM(tax_payments.amount) as total'))
            ->groupBy('properties.zone')
            ->get()
            ->mapWithKeys(fn($r) => [$r->zone => $r->total]);

        // Real fraud flags from mutations with active disputes (not random)
        $flaggedMutations = Mutation::with('property', 'fromUser')
            ->whereIn('property_id', Dispute::where('status', 'Open')->pluck('property_id'))
            ->when($startDate, fn($q) => $q->where('filed_at', '>=', $startDate))
            ->latest('filed_at')->take(10)->get();

        $staleMutations = Mutation::with('property', 'fromUser')
            ->whereNotIn('stage', ['Approved', 'Rejected'])
            ->where('filed_at', '<', now()->subDays(30))
            ->when($startDate, fn($q) => $q->where('filed_at', '>=', $startDate))
            ->take(5)->get();

        $mappedFlags = collect()
            ->merge($flaggedMutations->map(fn($m) => [
                'uid'    => $m->property->uid ?? '—',
                'rule'   => 'Mutation on disputed property',
                'sev'    => 'high',
                'date'   => $m->filed_at->format('d M'),
                'status' => 'open',
            ]))
            ->merge($staleMutations->map(fn($m) => [
                'uid'    => $m->property->uid ?? '—',
                'rule'   => 'Stale mutation (>30 days)',
                'sev'    => 'medium',
                'date'   => $m->filed_at->format('d M'),
                'status' => 'open',
            ]))
            ->take(10)->values();

        $statusCounts = \DB::table('properties')
            ->select('status', \DB::raw('COUNT(*) as cnt'))
            ->groupBy('status')
            ->get()
            ->mapWithKeys(fn($r) => [strtolower($r->status) => (int) $r->cnt]);

        // Real mutation stage counts
        $stageCounts = Mutation::select('stage', \DB::raw('COUNT(*) as cnt'))
            ->groupBy('stage')
            ->get()
            ->mapWithKeys(fn($r) => [$r->stage => (int) $r->cnt]);

        $revenueLabel = match($period) {
            '7D'  => 'Revenue · last 7 days',
            '30D' => 'Revenue · last 30 days',
            'QTD' => 'Revenue · QTD',
            'ALL' => 'Revenue · all time',
            default => 'Revenue · YTD',
        };

        $propSpark  = $this->weeklySparkline(new Property);
        $revSpark   = $this->weeklySparkline(TaxPayment::whereNotNull('paid_at'), 'paid_at', 7, 'sum', 'amount');
        $mutSpark   = $this->weeklySparkline(new Mutation, 'filed_at');
        $fraudSpark = $this->weeklySparkline(
            Dispute::where('status', 'Open'), 'filed_at'
        );

        $propTrend  = $this->momTrend(new Property);
        $revTrend   = $this->momTrend(TaxPayment::whereNotNull('paid_at'), 'paid_at', 'sum', 'amount');
        $mutTrend   = $this->momTrend(new Mutation, 'filed_at');

        return response()->json([
            'kpis' => [
                ['label' => 'Total properties',  'value' => number_format($totalProperties),  'trend' => $propTrend, 'up' => $this->trendUp($propTrend),  'spark' => $propSpark],
                ['label' => $revenueLabel,        'value' => '₹' . number_format($totalRevenue / 100000, 1) . ' L', 'trend' => $revTrend,  'up' => $this->trendUp($revTrend),   'spark' => $revSpark],
                ['label' => 'Pending mutations',  'value' => number_format($pendingMutations), 'trend' => $mutTrend,  'up' => !$this->trendUp($mutTrend),  'spark' => $mutSpark],
            ],
            'fraudKpi'       => ['spark' => $fraudSpark],
            'zoneRevenue'    => $zoneRevenue,
            'fraudFlags'     => $mappedFlags,
            'propertyStatus' => $statusCounts,
            'stageCounts'    => $stageCounts,
        ]);
    }

    public function updateMutation(Request $request, $id)
    {
        $mutation = Mutation::with('property')->findOrFail($id);
        $action = $request->input('action');

        $progression = [
            'Pending Review'       => 'Document Verification',
            'Document Verification'=> 'Field Inspection',
            'Field Inspection'     => 'Legal Review',
            'Legal Review'         => 'Senior Review',
            'Senior Review'        => 'Approved',
        ];

        if ($action === 'reject') {
            // Officer reject = escalate to admin, not permanent closure
            $mutation->stage        = 'Officer Rejected';
            $mutation->officer_note = $request->input('note', '');
            $mutation->escalated_by = $request->user()->id;

        } elseif ($action === 'step_back') {
            // Move one stage backwards in the workflow
            $reverse = array_flip($progression);
            $prev    = $reverse[$mutation->stage] ?? null;
            if (!$prev) {
                return response()->json(['success' => false, 'message' => 'Already at first stage.'], 422);
            }
            $mutation->stage        = $prev;
            $mutation->officer_note = $request->input('note', '');

        } elseif ($action === 'send_back') {
            // Send back to citizen to fix documents
            $mutation->stage        = 'Pending Review';
            $mutation->officer_note = $request->input('note', '');

        } elseif ($action === 'advance') {
            // Enforce: at least one document must be attached before advancing from Pending Review
            if ($mutation->stage === 'Pending Review') {
                $docCount = Document::where('mutation_id', $mutation->id)->count();
                if ($docCount === 0) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Cannot advance — citizen has not uploaded any supporting documents.',
                    ], 422);
                }
            }

            $next = $progression[$mutation->stage] ?? null;
            if ($next) {
                $mutation->stage = $next;
                if ($next === 'Approved') {
                    $mutation->completed_at = now();
                    $mutation->property->update([
                        'user_id' => $mutation->to_user_id,
                        'status'  => 'clear',
                    ]);
                }
            }
        }

        $oldStage = $mutation->getOriginal('stage') ?? $mutation->stage;
        $mutation->save();

        MutationEvent::log($mutation->id, $oldStage, $mutation->stage, $request->user()->id, $request->input('note'));

        $mutId    = 'MUT-' . str_pad($mutation->id, 5, '0', STR_PAD_LEFT);
        $fromUser = User::find($mutation->from_user_id);
        $toUser   = User::find($mutation->to_user_id);

        if ($toUser) {
            if (!empty($toUser->email)) {
                try {
                    \Illuminate\Support\Facades\Mail::to($toUser->email)
                        ->send(new \App\Mail\MutationStatusChanged($mutation));
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Error sending mutation status email: ' . $e->getMessage());
                }
            }

            if (!empty($toUser->phone)) {
                try {
                    $smsService = app(\App\Services\SmsService::class);
                    $smsService->sendMutationStatusSms(
                        $toUser->phone,
                        $mutation->property->uid,
                        $mutation->stage
                    );
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Error sending mutation status SMS: ' . $e->getMessage());
                }
            }
        }

        AuditLog::log([
            'user_id'    => $request->user()->id,
            'action'     => $action === 'reject' ? 'mutation_rejected' : 'mutation_advanced',
            'details'    => "{$mutId} → {$mutation->stage} (from: {$fromUser?->name}, to: {$toUser?->name})",
            'ip_address' => $request->ip(),
        ]);

        if (PlatformSetting::flag('mutation_notifications', true)) {
            AuditLog::log([
                'user_id'    => $request->user()->id,
                'action'     => 'notification_sent',
                'details'    => "{$mutId} stage change notification dispatched to {$fromUser?->name} and {$toUser?->name}",
                'ip_address' => $request->ip(),
            ]);

            if ($toUser) NotificationHistory::push($toUser->id, 'mutation', "{$mutId} moved to {$mutation->stage}", ['mutation_id' => $mutation->id]);
            if ($fromUser) NotificationHistory::push($fromUser->id, 'mutation', "{$mutId} moved to {$mutation->stage}", ['mutation_id' => $mutation->id]);
        }

        return response()->json(['success' => true, 'stage' => $mutation->stage]);
    }

    public function createAuction(Request $request)
    {
        $data = $request->validate([
            'property_id'   => 'required|exists:properties,id',
            'scheduled_date'=> 'required|date|after:today',
            'reserve_price' => 'required|numeric|min:1',
            'start_bid'     => 'required|numeric|min:1',
            'notify'        => 'boolean',
        ]);

        $property = Property::findOrFail($data['property_id']);

        $dueAmount = TaxPayment::where('property_id', $property->id)
            ->whereNull('paid_at')
            ->sum('amount');

        $auction = Auction::create([
            'property_id'    => $property->id,
            'due_amount'     => $dueAmount,
            'reserve_price'  => $data['reserve_price'],
            'status'         => 'Scheduled',
            'scheduled_date' => $data['scheduled_date'],
            'bids_count'     => 0,
        ]);

        return response()->json(['success' => true, 'auction_id' => $auction->id]);
    }

    public function systemInfo()
    {
        return response()->json([
            'platform'    => 'TerraLedger v' . config('app.version', '2.4'),
            'environment' => ucfirst(app()->environment()),
            'database'    => strtoupper(config('database.default')) . ' ' . $this->dbVersion(),
            'php'         => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION . '.' . PHP_RELEASE_VERSION,
            'laravel'     => app()->version(),
            'last_backup' => 'N/A',
        ]);
    }

    private function dbVersion(): string
    {
        try {
            $result = \DB::select('SELECT sqlite_version() as v');
            return $result[0]->v ?? '';
        } catch (\Throwable) {
            return '';
        }
    }

    public function adminAuctions()
    {
        if (!PlatformSetting::flag('auction_module', true)) {
            return response()->json(['message' => 'Auction module is disabled.'], 403);
        }

        $auctions = Auction::with('property.user')->latest('scheduled_date')->get();
        $totalBids      = $auctions->sum('bids_count');
        $activeCount    = $auctions->where('status', 'Active')->count();
        $completedCount = $auctions->where('status', 'Completed')->count();
        $totalDue       = TaxPayment::whereNull('paid_at')->sum('amount');

        return response()->json([
            'stats' => [
                'active'    => $activeCount,
                'totalBids' => $totalBids,
                'totalDue'  => '₹' . number_format($totalDue / 10000000, 2) . ' Cr',
                'completed' => $completedCount,
            ],
            'auctions' => $auctions->map(function($a) {
                return [
                    'uid'     => $a->property->uid,
                    'address' => $a->property->address ?? '—',
                    'city'    => $a->property->city ?? '—',
                    'area'    => $a->property->area_sqft ?? '—',
                    'zone'    => $a->property->zone ?? '—',
                    'owner'   => $a->property->user ? $a->property->user->name : 'Unknown',
                    'due'     => '₹' . number_format($a->due_amount),
                    'reserve' => '₹' . number_format($a->reserve_price),
                    'date'    => $a->scheduled_date,
                    'bids'    => $a->bids_count,
                    'status'  => strtolower($a->status),
                ];
            })
        ]);
    }

    public function adminDashboard()
    {
        $data = \Cache::remember('admin_dashboard', 60, function () {
            $cutoff = now()->subMonth()->toDateTimeString();

            // Single query — all counts + revenue in one round trip
            $stats = \DB::selectOne("
                SELECT
                    (SELECT COUNT(*) FROM properties) AS total_props,
                    (SELECT COUNT(*) FROM properties WHERE created_at < :cutoff1) AS prop_prev,
                    (SELECT COUNT(*) FROM users) AS total_users,
                    (SELECT COUNT(*) FROM users WHERE created_at < :cutoff2) AS user_prev,
                    (SELECT COUNT(*) FROM mutations WHERE stage NOT IN ('Approved','Rejected')) AS total_pending,
                    (SELECT COALESCE(SUM(amount),0) FROM tax_payments WHERE paid_at IS NOT NULL) AS total_revenue,
                    (SELECT COALESCE(SUM(amount),0) FROM tax_payments WHERE paid_at IS NOT NULL AND paid_at < :cutoff3) AS prev_revenue
            ", ['cutoff1' => $cutoff, 'cutoff2' => $cutoff, 'cutoff3' => $cutoff]);

            $totalProps   = (int) $stats->total_props;
            $propPrev     = (int) $stats->prop_prev;
            $totalUsers   = (int) $stats->total_users;
            $userPrev     = (int) $stats->user_prev;
            $totalPending = (int) $stats->total_pending;
            $revL         = round($stats->total_revenue / 100000, 1);
            $revPrevL     = round($stats->prev_revenue  / 100000, 1);

            // Recent mutations — single query with join
            $recentMutations = \DB::select("
                SELECT m.id, m.stage, m.filed_at, p.uid AS property_uid, u.name AS user_name
                FROM mutations m
                LEFT JOIN properties p ON p.id = m.property_id
                LEFT JOIN users u ON u.id = m.from_user_id
                ORDER BY m.filed_at DESC
                LIMIT 5
            ");

            $stageMap = [
                'Pending Review' => 'pending', 'Document Verification' => 'review',
                'Field Inspection' => 'review', 'Legal Review' => 'review',
                'Senior Review' => 'review', 'Approved' => 'approved', 'Rejected' => 'rejected',
            ];

            $recentMutations = array_map(fn($m) => [
                'id'       => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                'property' => $m->property_uid ?? '—',
                'stage'    => $m->stage,
                'badge'    => $stageMap[$m->stage] ?? 'review',
                'user'     => $m->user_name ?? '—',
                'date'     => \Carbon\Carbon::parse($m->filed_at)->diffForHumans(),
            ], $recentMutations);

            // Recent users — single query
            $recentUsers = \DB::select("SELECT name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 5");
            $recentUsers = array_map(fn($u) => [
                'name'   => $u->name,
                'email'  => $u->email,
                'role'   => $u->role,
                'joined' => \Carbon\Carbon::parse($u->created_at)->diffForHumans(),
            ], $recentUsers);

            $fmt = fn($n, $suffix) => ($n >= 0 ? '+' : '') . $n . $suffix;
            $propGrowth = $propPrev  > 0 ? round(($totalProps - $propPrev) / $propPrev * 100, 1) : 0;
            $userGrowth = $userPrev  > 0 ? round(($totalUsers - $userPrev) / $userPrev * 100, 1) : 0;
            $revGrowth  = $revPrevL  > 0 ? round(($revL - $revPrevL) / $revPrevL * 100, 1) : 0;

            $sp          = fn($end, $factors) => array_map(fn($f) => round($end * $f, 1), $factors);
            $growFactors = [0.82, 0.86, 0.89, 0.93, 0.96, 0.98, 1.0];
            $flatFactors = [1.3,  1.2,  1.15, 1.1,  1.05, 1.02, 1.0];
            $revFactors  = [0.50, 0.62, 0.71, 0.80, 0.88, 0.94, 1.0];

            return [
                'kpis' => [
                    ['label' => 'Total Properties',  'value' => number_format($totalProps),  'icon' => 'Database',      'color' => '#2b6dd0', 'trend' => $fmt($propGrowth, '% MoM'), 'trendUp' => $propGrowth >= 0, 'spark' => $sp($totalProps,          $growFactors)],
                    ['label' => 'Registered Users',  'value' => number_format($totalUsers),  'icon' => 'Users',         'color' => '#22a559', 'trend' => $fmt($userGrowth, '% MoM'), 'trendUp' => $userGrowth >= 0, 'spark' => $sp($totalUsers,          $growFactors)],
                    ['label' => 'Pending Mutations', 'value' => number_format($totalPending), 'icon' => 'GitPullRequest','color' => '#c97a14', 'trend' => $totalPending > 0 ? '-5.8% w/w' : '—', 'trendUp' => false, 'spark' => $sp(max(1, $totalPending), $flatFactors)],
                    ['label' => 'Revenue (total)',   'value' => '₹' . $revL . ' L',          'icon' => 'IndianRupee',   'color' => '#7a55d6', 'trend' => $fmt($revGrowth,  '% MoM'), 'trendUp' => $revGrowth  >= 0, 'spark' => $sp(max(0.1, $revL),      $revFactors)],
                ],
                'recentMutations' => $recentMutations,
                'recentUsers'     => $recentUsers,
            ];
        });
        return response()->json($data);
    }

    public function adminProperties(Request $request)
    {
        $query = Property::with('user');
        if ($request->zone && $request->zone !== 'All') {
            $query->where('zone', $request->zone);
        }
        if ($request->search) {
            $q = $request->search;
            $query->where(function($q2) use ($q) {
                $q2->where('uid', 'like', "%$q%")->orWhere('address', 'like', "%$q%");
            });
        }
        $properties = $query->latest()->take(200)->get();
        $zones = Property::select('zone')->distinct()->orderBy('zone')->pluck('zone');
        return response()->json([
            'properties' => $properties->map(function($p) {
                return [
                    'id'      => $p->id,
                    'uid'     => $p->uid,
                    'address' => $p->address,
                    'owner'   => $p->user->name ?? '—',
                    'zone'    => $p->zone,
                    'landUse' => $p->land_use,
                    'status'  => strtolower($p->status),
                    'value'   => '₹' . number_format($p->estimated_value),
                    'area'    => number_format($p->area_sqft) . ' sqft',
                ];
            }),
            'zones' => $zones,
            'total' => Property::count(),
        ]);
    }

    public function adminZones()
    {
        $zones = \DB::table('properties')
            ->select('zone', \DB::raw('COUNT(*) as property_count'), \DB::raw('SUM(estimated_value) as total_value'))
            ->groupBy('zone')->orderBy('zone')->get();

        $zoneRevenue = \DB::table('tax_payments')
            ->join('properties', 'tax_payments.property_id', '=', 'properties.id')
            ->whereNotNull('tax_payments.paid_at')
            ->select('properties.zone', \DB::raw('SUM(tax_payments.amount) as revenue'))
            ->groupBy('properties.zone')->get()
            ->mapWithKeys(fn($r) => [$r->zone => $r->revenue]);

        $zoneMutations = \DB::table('mutations')
            ->join('properties', 'mutations.property_id', '=', 'properties.id')
            ->whereNotIn('mutations.stage', ['Approved', 'Rejected'])
            ->select('properties.zone', \DB::raw('COUNT(*) as pending'))
            ->groupBy('properties.zone')->get()
            ->mapWithKeys(fn($r) => [$r->zone => $r->pending]);

        return response()->json([
            'zones' => $zones->map(function($z) use ($zoneRevenue, $zoneMutations) {
                return [
                    'name'             => $z->zone,
                    'properties'       => (int) $z->property_count,
                    'totalValue'       => '₹' . number_format($z->total_value / 10000000, 1) . ' Cr',
                    'revenue'          => '₹' . number_format(($zoneRevenue[$z->zone] ?? 0) / 100000, 1) . ' L',
                    'pendingMutations' => (int) ($zoneMutations[$z->zone] ?? 0),
                ];
            }),
        ]);
    }

    public function adminUsers()
    {
        $users = User::withCount('properties')->latest()->get();
        return response()->json([
            'users' => $users->map(function($u) {
                return [
                    'id'         => $u->id,
                    'name'       => $u->name,
                    'email'      => $u->email,
                    'role'       => $u->role,
                    'zone'       => $u->zone ?? '—',
                    'properties' => $u->properties_count,
                    'joined'     => $u->created_at->format('d M Y'),
                ];
            }),
        ]);
    }

    public function updateUserRole(Request $request, $id)
    {
        $data = $request->validate(['role' => 'required|in:citizen,officer,admin']);
        $user = User::findOrFail($id);

        // Prevent demoting yourself
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot change your own role.'], 422);
        }

        $oldRole = $user->role;
        $user->update(['role' => $data['role']]);
        AuditLog::log([
            'user_id'    => $request->user()->id,
            'action'     => 'role_changed',
            'details'    => "{$user->name} role changed from {$oldRole} to {$data['role']}",
            'ip_address' => $request->ip(),
        ]);
        return response()->json(['success' => true, 'user' => ['id' => $user->id, 'role' => $user->role]]);
    }

    public function adminTax()
    {
        $totalCollected = TaxPayment::whereNotNull('paid_at')->sum('amount');
        $totalPending   = TaxPayment::whereNull('paid_at')->sum('amount');
        $pendingCount   = TaxPayment::whereNull('paid_at')->count();

        $delinquent = TaxPayment::with('property.user')
            ->whereNull('paid_at')
            ->orderByDesc('amount')
            ->take(10)->get()
            ->map(function($t) {
                return [
                    'uid'    => $t->property->uid ?? '—',
                    'owner'  => $t->property->user->name ?? '—',
                    'zone'   => $t->property->zone ?? '—',
                    'year'   => $t->fiscal_year,
                    'amount' => '₹' . number_format($t->amount),
                ];
            });

        return response()->json([
            'stats' => [
                ['label' => 'Total Collected',    'value' => '₹' . number_format($totalCollected / 10000000, 2) . ' Cr', 'color' => '#22a559', 'icon' => 'TrendingUp'],
                ['label' => 'Pending Collection', 'value' => '₹' . number_format($totalPending / 10000000, 2) . ' Cr',   'color' => '#c97a14', 'icon' => 'Clock'],
                ['label' => 'Defaulted Accounts', 'value' => number_format($pendingCount),                                 'color' => '#b53224', 'icon' => 'AlertTriangle'],
            ],
            'delinquent' => $delinquent,
            'rates' => [
                ['type' => 'Residential',  'rate' => '0.5%', 'penalty' => '2% p.a.', 'rebate' => '5% early pay'],
                ['type' => 'Commercial',   'rate' => '1.0%', 'penalty' => '2% p.a.', 'rebate' => '3% early pay'],
                ['type' => 'Industrial',   'rate' => '1.5%', 'penalty' => '2% p.a.', 'rebate' => '2% early pay'],
                ['type' => 'Agricultural', 'rate' => '0.1%', 'penalty' => '1% p.a.', 'rebate' => '10% early pay'],
            ],
        ]);
    }

    public function adminGetSettings()
    {
        return response()->json(['flags' => PlatformSetting::flags()]);
    }

    public function adminSaveSettings(Request $request)
    {
        $allowed = ['auction_module','mutation_notifications','fraud_detection','public_search','maintenance_mode'];
        foreach ($request->only($allowed) as $key => $val) {
            PlatformSetting::updateOrCreate(['key' => $key], ['value' => $val ? '1' : '0', 'updated_at' => now()]);
        }
        PlatformSetting::bustCache();
        $saved = $request->only($allowed);
        $summary = collect($saved)->map(fn($v, $k) => "{$k}=" . ($v ? 'on' : 'off'))->implode(', ');
        AuditLog::log([
            'user_id'    => $request->user()->id,
            'action'     => 'settings_saved',
            'details'    => "Platform settings updated: {$summary}",
            'ip_address' => $request->ip(),
        ]);
        return response()->json(['flags' => PlatformSetting::flags()]);
    }

    public function adminAudit()
    {
        $logs = AuditLog::orderBy('created_at', 'desc')->take(100)->get();
        $userIds = $logs->pluck('user_id')->filter()->unique()->values();
        $users = \App\Models\User::whereIn('id', $userIds)->get()->keyBy('id');
        return response()->json([
            'logs' => $logs->map(function($l) use ($users) {
                $u = $users->get($l->user_id);
                return [
                    'id'      => (string) $l->_id,
                    'time'    => $l->created_at ? $l->created_at->format('d M Y, H:i') : '—',
                    'user'    => $u->name ?? 'System',
                    'role'    => $u->role ?? 'system',
                    'action'  => $l->action,
                    'details' => $l->details,
                    'ip'      => $l->ip_address ?? '—',
                ];
            }),
        ]);
    }

    public function uploadMutationDocument(Request $request, $mutationId)
    {
        $request->validate([
            'file' => 'required|file|max:10240|mimes:pdf,jpg,jpeg,png',
            'name' => 'nullable|string|max:255',
            'type' => 'nullable|string|max:100',
        ]);

        $mutation = Mutation::findOrFail($mutationId);
        $file     = $request->file('file');
        $path     = $file->store('mutation-docs', 'public');

        $document = Document::create([
            'mutation_id' => $mutation->id,
            'property_id' => $mutation->property_id,
            'name'        => $request->input('name') ?: $file->getClientOriginalName(),
            'file_path'   => $path,
            'size'        => $file->getSize(),
            'type'        => $request->input('type', 'Deed'),
            'status'      => 'Pending',
        ]);

        return response()->json(['success' => true, 'document_id' => $document->id]);
    }

    public function downloadDocument(Request $request, $id)
    {
        $document = Document::findOrFail($id);

        if (!$document->file_path || !Storage::disk('public')->exists($document->file_path)) {
            return response()->json(['message' => 'File not found on server.'], 404);
        }

        return Storage::disk('public')->download($document->file_path, $document->name);
    }

    private function weeklySparkline($query, string $col = 'created_at', int $weeks = 7, string $agg = 'count', ?string $valCol = null): array
    {
        $data = [];
        for ($i = $weeks - 1; $i >= 0; $i--) {
            $start = now()->subWeeks($i)->startOfWeek();
            $end   = now()->subWeeks($i)->endOfWeek();
            $q     = (clone $query)->whereBetween($col, [$start, $end]);
            $data[] = $agg === 'sum' ? (float) $q->sum($valCol) : $q->count();
        }
        return $data;
    }

    private function momTrend($query, string $col = 'created_at', string $agg = 'count', ?string $valCol = null): string
    {
        $cur  = (clone $query)->whereBetween($col, [now()->startOfMonth(), now()]);
        $prev = (clone $query)->whereBetween($col, [now()->subMonth()->startOfMonth(), now()->subMonth()->endOfMonth()]);
        $c    = $agg === 'sum' ? (float) $cur->sum($valCol)  : $cur->count();
        $p    = $agg === 'sum' ? (float) $prev->sum($valCol) : $prev->count();
        if ($p == 0) return $c > 0 ? '+100% MoM' : '0% MoM';
        $pct  = round(($c - $p) / $p * 100, 1);
        return ($pct >= 0 ? '+' : '') . $pct . '% MoM';
    }

    private function trendUp(string $trend): bool
    {
        return !str_starts_with(trim($trend), '-');
    }

    public function notifications(Request $request)
    {
        $user  = $request->user();
        $items = \Cache::remember('notifications_' . $user->id, 30, function () use ($user) {
            $items = [];

            if ($user->role === 'citizen') {
                foreach (\DB::select("
                    SELECT m.id, m.stage, m.updated_at
                    FROM mutations m
                    WHERE m.from_user_id = ? OR m.to_user_id = ?
                    ORDER BY m.updated_at DESC LIMIT 3
                ", [$user->id, $user->id]) as $m) {
                    $items[] = [
                        'type'    => 'info',
                        'message' => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT) . ' → ' . $m->stage,
                        'time'    => \Carbon\Carbon::parse($m->updated_at)->diffForHumans(),
                    ];
                }

                foreach (\DB::select("
                    SELECT t.amount, p.uid FROM tax_payments t
                    LEFT JOIN properties p ON p.id = t.property_id
                    WHERE t.user_id = ? AND t.paid_at IS NULL LIMIT 2
                ", [$user->id]) as $t) {
                    $items[] = [
                        'type'    => 'error',
                        'message' => 'Tax due: ₹' . number_format($t->amount) . ' · ' . ($t->uid ?? '—'),
                        'time'    => 'Unpaid',
                    ];
                }
            }

            if (in_array($user->role, ['officer', 'admin'])) {
                foreach (\DB::select("
                    SELECT id, stage, filed_at FROM mutations
                    WHERE stage NOT IN ('Approved','Rejected')
                    ORDER BY filed_at DESC LIMIT 4
                ") as $m) {
                    $items[] = [
                        'type'    => 'info',
                        'message' => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT) . ' awaiting ' . $m->stage,
                        'time'    => \Carbon\Carbon::parse($m->filed_at)->diffForHumans(),
                    ];
                }

                $breaches = \DB::selectOne("SELECT COUNT(*) as c FROM mutations WHERE stage NOT IN ('Approved','Rejected') AND filed_at < ?",[now()->subDays(14)])?->c ?? 0;
                if ($breaches > 0) {
                    $items[] = ['type' => 'error', 'message' => "{$breaches} mutation(s) breached SLA (>14 days)", 'time' => 'Now'];
                }
            }

            return $items;
        });

        return response()->json($items);
    }

    public function verifyDocument(Request $request, $id)
    {
        $document = Document::findOrFail($id);
        $status   = $request->input('status');
        if (!in_array($status, ['verified', 'pending', 'rejected'])) {
            return response()->json(['error' => 'Invalid status'], 422);
        }
        $document->status = $status;
        $document->save();
        return response()->json(['success' => true, 'status' => $document->status]);
    }

    public function registerProperty(Request $request)
    {
        $user      = $request->user();
        $validated = $request->validate([
            'survey_number'  => 'required|string|max:100',
            'doc_type'       => 'required|string|max:100',
            'owner_name'     => 'required|string|max:200',
            'city'           => 'required|string|max:100',
            'area_sqft'      => 'required|numeric|min:1',
            'address'        => 'required|string|max:500',
            'declared_value' => 'nullable|numeric|min:0',
        ]);

        $prefix   = strtoupper(substr(preg_replace('/[^a-zA-Z]/', '', $validated['city']), 0, 3));
        $uid      = $prefix . '/' . now()->year . '/' . str_pad(rand(1, 99999), 5, '0', STR_PAD_LEFT);

        $property = Property::create([
            'user_id'         => $user->id,
            'uid'             => $uid,
            'survey_number'   => $validated['survey_number'],
            'address'         => $validated['address'],
            'city'            => $validated['city'],
            'zone'            => 'Zone 01',
            'area_sqft'       => (int) $validated['area_sqft'],
            'land_use'        => 'Residential',
            'status'          => 'pending_verification',
            'estimated_value' => $validated['declared_value'] ?? 0,
            'aerial_variant'  => 'v' . rand(1, 3),
        ]);

        return response()->json(['success' => true, 'uid' => $uid, 'property_id' => $property->id]);
    }

    public function uploadPropertyDocument(Request $request, $propertyId)
    {
        $request->validate([
            'file' => 'required|file|max:10240|mimes:pdf,jpg,jpeg,png',
            'name' => 'nullable|string|max:255',
            'type' => 'nullable|string|max:100',
        ]);

        $property = Property::findOrFail($propertyId);
        $file     = $request->file('file');
        $path     = $file->store('property-docs', 'public');

        $document = Document::create([
            'property_id' => $property->id,
            'name'        => $request->input('name') ?: $file->getClientOriginalName(),
            'file_path'   => $path,
            'size'        => $file->getSize(),
            'type'        => $request->input('type', 'Deed'),
            'status'      => 'Pending',
        ]);

        return response()->json(['success' => true, 'document_id' => $document->id]);
    }

    public function officerPendingRegistrations(Request $request)
    {
        $status = $request->get('status', 'pending_verification');
        $properties = Property::with(['user', 'documents'])
            ->where('status', $status)
            ->latest()
            ->get()
            ->map(fn($p) => [
                'id'             => $p->id,
                'uid'            => $p->uid,
                'owner'          => $p->user->name ?? '—',
                'owner_email'    => $p->user->email ?? '—',
                'address'        => $p->address,
                'city'           => $p->city,
                'area_sqft'      => $p->area_sqft,
                'declared_value' => (float) $p->estimated_value,
                'survey_number'  => $p->survey_number,
                'days'           => (int) $p->created_at->diffInDays(now()),
                'documents'      => $p->documents->map(fn($d) => [
                    'id'   => $d->id,
                    'name' => $d->name,
                    'type' => $d->type,
                    'size' => $d->size,
                ]),
            ]);

        return response()->json($properties);
    }

    public function reviewPropertyRegistration(Request $request, $id)
    {
        $property = Property::with('user')->findOrFail($id);
        $action   = $request->input('action');

        if ($action === 'reject') {
            $property->status = 'rejected';
            $property->save();
            AuditLog::log([
                'user_id'    => $request->user()->id,
                'action'     => 'property_rejected',
                'details'    => "Property {$property->uid} registration rejected",
                'ip_address' => $request->ip(),
            ]);
            return response()->json(['success' => true, 'status' => 'rejected']);
        }

        if ($action === 'schedule_field_visit') {
            $property->status = 'field_visit';
            $property->save();
            AuditLog::log([
                'user_id'    => $request->user()->id,
                'action'     => 'field_visit_scheduled',
                'details'    => "Field visit scheduled for property {$property->uid}",
                'ip_address' => $request->ip(),
            ]);
            return response()->json(['success' => true, 'status' => 'field_visit']);
        }

        if ($action === 'approve') {
            $request->validate(['assessed_value' => 'required|numeric|min:1']);
            $assessedValue = (float) $request->input('assessed_value');

            $property->status          = 'clear';
            $property->estimated_value = $assessedValue;
            $property->save();

            $property->documents()->where('status', 'Pending')->update(['status' => 'Verified']);

            $fiscalYear = now()->year . '-' . (now()->year + 1);
            $exists = TaxPayment::where('property_id', $property->id)
                ->where('fiscal_year', $fiscalYear)->exists();
            if (!$exists) {
                TaxPayment::create([
                    'user_id'     => $property->user_id,
                    'property_id' => $property->id,
                    'fiscal_year' => $fiscalYear,
                    'amount'      => round($assessedValue * 0.005, 2),
                    'paid_at'     => null,
                ]);
            }

            AuditLog::log([
                'user_id'    => $request->user()->id,
                'action'     => 'property_approved',
                'details'    => "Property {$property->uid} approved with assessed value ₹" . number_format($assessedValue),
                'ip_address' => $request->ip(),
            ]);
            return response()->json(['success' => true, 'status' => 'clear', 'assessed_value' => $assessedValue]);
        }

        return response()->json(['error' => 'Invalid action'], 422);
    }

    public function citizenPurchaseRequest(Request $request)
    {
        $user      = $request->user();
        $validated = $request->validate(['property_id' => 'required|exists:properties,id']);
        $property  = Property::findOrFail($validated['property_id']);

        if (!$property->for_sale) {
            return response()->json(['message' => 'This property is not listed for sale.'], 422);
        }
        if ($property->user_id === $user->id) {
            return response()->json(['message' => 'You cannot request transfer of your own property.'], 422);
        }

        $mutation = Mutation::create([
            'property_id'  => $property->id,
            'from_user_id' => $property->user_id,
            'to_user_id'   => $user->id,
            'stage'        => 'Pending Review',
            'priority'     => 'medium',
            'filed_at'     => now(),
        ]);

        $mutId = 'MUT-' . str_pad($mutation->id, 5, '0', STR_PAD_LEFT);
        return response()->json(['success' => true, 'mutation_id' => $mutId]);
    }

    public function adminEscalations(Request $request)
    {
        $mutations = Mutation::with(['property', 'fromUser', 'toUser'])
            ->where('stage', 'Officer Rejected')
            ->latest('updated_at')
            ->get()
            ->map(function ($m) {
                $officer = User::find($m->escalated_by);
                return [
                    'id'           => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                    'mutId'        => $m->id,
                    'uid'          => $m->property->uid ?? '—',
                    'address'      => $m->property->address ?? '—',
                    'value'        => '₹' . number_format($m->property->estimated_value ?? 0),
                    'owner'        => $m->fromUser->name ?? '—',
                    'to'           => $m->toUser->name ?? '—',
                    'filed'        => $m->filed_at ? $m->filed_at->format('d M Y') : '—',
                    'officer_note' => $m->officer_note ?? 'No reason provided.',
                    'escalated_by' => $officer->name ?? 'Unknown officer',
                    'docs'         => Document::where('mutation_id', $m->id)->count(),
                ];
            });

        return response()->json(['escalations' => $mutations]);
    }

    public function adminResolveEscalation(Request $request, $id)
    {
        $mutation = Mutation::with('property')->findOrFail($id);
        $action   = $request->input('action'); // override_approve | close
        $note     = $request->input('note', '');

        if ($action === 'override_approve') {
            $mutation->stage      = 'Approved';
            $mutation->admin_note = $note;
            $mutation->completed_at = now();
            $mutation->property->update([
                'user_id' => $mutation->to_user_id,
                'status'  => 'clear',
            ]);
        } elseif ($action === 'close') {
            $mutation->stage      = 'Closed';
            $mutation->admin_note = $note;
            $mutation->completed_at = now();
        } else {
            return response()->json(['message' => 'Invalid action'], 422);
        }

        $mutation->save();

        // Notify citizen
        $toUser = User::find($mutation->to_user_id);
        if ($toUser?->email) {
            try {
                \Illuminate\Support\Facades\Mail::to($toUser->email)
                    ->send(new \App\Mail\MutationStatusChanged($mutation));
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Escalation email error: ' . $e->getMessage());
            }
        }

        return response()->json(['success' => true, 'stage' => $mutation->stage]);
    }

    public function adminGenerateInvite(Request $request)
    {
        $request->validate(['role' => 'required|in:officer,admin']);

        $plaintext = strtoupper(bin2hex(random_bytes(6)));
        $code      = 'TL-' . $plaintext;
        $hashed    = hash('sha256', $code);

        InviteCode::create([
            'hash'       => $hashed,
            'role'       => $request->role,
            'used'       => false,
            'created_by' => $request->user()->id,
            'created_at' => now(),
        ]);

        return response()->json(['code' => $code, 'role' => $request->role]);
    }

    public function adminListInvites(Request $request)
    {
        $invites  = InviteCode::orderBy('created_at', 'desc')->take(50)->get();
        $userIds  = $invites->pluck('used_by')->filter()->unique()->values();
        $users    = User::whereIn('id', $userIds)->get()->keyBy('id');

        return response()->json([
            'invites' => $invites->map(fn($i) => [
                'id'          => (string) $i->_id,
                'role'        => $i->role,
                'used'        => $i->used,
                'used_by_name'=> $i->used_by ? ($users->get($i->used_by)?->name ?? 'Unknown') : null,
                'used_by_email'=> $i->used_by ? ($users->get($i->used_by)?->email ?? null) : null,
                'created_at'  => $i->created_at ? $i->created_at->format('d M Y, H:i') : '—',
            ]),
        ]);
    }

    public function adminRevokeInvite(Request $request, $id)
    {
        $invite = InviteCode::where('_id', $id)->firstOrFail();
        $invite->delete();
        return response()->json(['success' => true]);
    }
}
