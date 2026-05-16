<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Property;
use App\Models\Mutation;
use App\Models\TaxPayment;
use App\Models\Dispute;
use App\Models\Document;
use App\Models\Auction;
use App\Models\AuditLog;
use App\Models\User;
use App\Models\PlatformSetting;

class ApiController extends Controller
{
    public function citizenDashboard(Request $request)
    {
        $user = $request->user();
        $properties = Property::where('user_id', $user->id)->get();
        $mutations = Mutation::where('from_user_id', $user->id)->orWhere('to_user_id', $user->id)->with('property')->latest('filed_at')->take(5)->get();
        $taxDue = TaxPayment::where('user_id', $user->id)->whereNull('paid_at')->sum('amount');
        
        return response()->json([
            'stats' => [
                ['label' => 'Total Properties', 'value' => $properties->count()],
                ['label' => 'Pending Mutations', 'value' => $mutations->where('stage', '!=', 'Approved')->where('stage', '!=', 'Rejected')->count()],
                ['label' => 'Tax Due', 'value' => '₹' . number_format($taxDue)]
            ],
            'activity' => $mutations->map(function($m) {
                return [
                    'id' => $m->id,
                    'title' => 'Mutation ' . $m->stage,
                    'property' => $m->property->address,
                    'date' => $m->filed_at->diffForHumans()
                ];
            }),
            'taxDueAmount' => $taxDue
        ]);
    }

    public function properties(Request $request)
    {
        // Citizen properties
        $user = $request->user();
        if ($user && $user->role === 'citizen') {
            return Property::where('user_id', $user->id)->get();
        }
        return Property::all();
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

    public function citizenTaxes(Request $request)
    {
        $user = $request->user();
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
        return response()->json([
            'payments' => $all,
            'totalDue' => $all->where('status', 'due')->sum('amount'),
            'dueCount' => $all->where('status', 'due')->count(),
        ]);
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

    public function citizenDocuments(Request $request)
    {
        $user = $request->user();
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
        return response()->json(['documents' => $documents]);
    }

    public function citizenReceipts(Request $request)
    {
        $user = $request->user();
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
        return response()->json([
            'payments'  => $payments,
            'totalPaid' => $totalPaid,
            'totalDue'  => $totalDue,
        ]);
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

        $sorted = $flags->sortByDesc(fn($f) => $f['sev'] === 'high' ? 2 : ($f['sev'] === 'medium' ? 1 : 0))->values();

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
        // For demo: just acknowledge the dismiss
        return response()->json(['success' => true, 'message' => "Flag {$id} dismissed"]);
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
        }
        return response()->json(['success' => true, 'status' => $dispute->status]);
    }

    public function officerMutations(Request $request)
    {
        $query = Mutation::with('property', 'fromUser', 'toUser');
        if ($request->has('stage') && $request->stage != 'All') {
            $query->where('stage', $request->stage);
        }
        $mutations = $query->latest('filed_at')->get();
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
                'to'       => $m->toUser ? $m->toUser->name : '—',
                'address'  => $m->property->address,
                'stage'    => $stage,
                'rawStage' => $m->stage,
                'filed'    => $m->filed_at->format('d M'),
                'days'     => (int) $m->filed_at->diffInDays(now()),
                'value'    => '₹' . number_format($m->property->estimated_value),
                'priority' => $m->priority,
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

        $fraudFlags = AuditLog::where('action', 'like', '%fraud%')
            ->when($startDate, fn($q) => $q->where('created_at', '>=', $startDate))
            ->orderBy('created_at', 'desc')->take(5)->get();

        $mappedFlags = $fraudFlags->map(function($l) {
            return [
                'uid'    => 'BLR/SR/' . rand(1000, 9999),
                'rule'   => $l->details ?? 'Anomaly detected',
                'sev'    => ['high', 'medium', 'low'][array_rand(['high','medium','low'])],
                'date'   => $l->created_at->format('d M'),
                'status' => 'pending',
            ];
        });

        $statusCounts = \DB::table('properties')
            ->select('status', \DB::raw('COUNT(*) as cnt'))
            ->groupBy('status')
            ->get()
            ->mapWithKeys(fn($r) => [strtolower($r->status) => (int) $r->cnt]);

        $revenueLabel = match($period) {
            '7D'  => 'Revenue · last 7 days',
            '30D' => 'Revenue · last 30 days',
            'QTD' => 'Revenue · QTD',
            'ALL' => 'Revenue · all time',
            default => 'Revenue · YTD',
        };

        return response()->json([
            'kpis' => [
                ['label' => 'Total properties',  'value' => number_format($totalProperties)],
                ['label' => $revenueLabel,        'value' => '₹' . number_format($totalRevenue / 100000, 1) . ' L'],
                ['label' => 'Pending mutations',  'value' => number_format($pendingMutations)],
            ],
            'zoneRevenue'    => $zoneRevenue,
            'fraudFlags'     => $mappedFlags,
            'propertyStatus' => $statusCounts,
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
            $mutation->stage = 'Rejected';
            $mutation->completed_at = now();
        } elseif ($action === 'advance') {
            $next = $progression[$mutation->stage] ?? null;
            if ($next) {
                $mutation->stage = $next;
                if ($next === 'Approved') {
                    $mutation->completed_at = now();
                    $mutation->property->update(['user_id' => $mutation->to_user_id]);
                }
            }
        }

        $mutation->save();
        return response()->json(['success' => true, 'stage' => $mutation->stage]);
    }

    public function adminAuctions()
    {
        if (!PlatformSetting::flag('auction_module', true)) {
            return response()->json(['message' => 'Auction module is disabled.'], 403);
        }

        $auctions = Auction::with('property.user')->latest('scheduled_date')->get();
        return response()->json([
            'auctions' => $auctions->map(function($a) {
                return [
                    'uid' => $a->property->uid,
                    'owner' => $a->property->user ? $a->property->user->name : 'Unknown',
                    'due' => '₹' . number_format($a->due_amount),
                    'reserve' => '₹' . number_format($a->reserve_price),
                    'date' => $a->scheduled_date,
                    'bids' => $a->bids_count,
                    'status' => strtolower($a->status),
                ];
            })
        ]);
    }

    public function adminDashboard()
    {
        $stageMap = [
            'Pending Review' => 'pending', 'Document Verification' => 'review',
            'Field Inspection' => 'review', 'Legal Review' => 'review',
            'Senior Review' => 'review', 'Approved' => 'approved', 'Rejected' => 'rejected',
        ];

        $recentMutations = Mutation::with('property', 'fromUser')
            ->latest('filed_at')->take(5)->get()->map(function($m) use ($stageMap) {
                return [
                    'id'       => 'MUT-' . str_pad($m->id, 5, '0', STR_PAD_LEFT),
                    'property' => $m->property->uid ?? '—',
                    'stage'    => $m->stage,
                    'badge'    => $stageMap[$m->stage] ?? 'review',
                    'user'     => $m->fromUser->name ?? '—',
                    'date'     => $m->filed_at->diffForHumans(),
                ];
            });

        $recentUsers = User::latest()->take(5)->get()->map(function($u) {
            return [
                'name'   => $u->name,
                'email'  => $u->email,
                'role'   => $u->role,
                'joined' => $u->created_at->diffForHumans(),
            ];
        });

        // Real totals
        $totalProps    = Property::count();
        $totalUsers    = User::count();
        $totalPending  = Mutation::whereNotIn('stage', ['Approved', 'Rejected'])->count();
        $totalRevenue  = TaxPayment::whereNotNull('paid_at')->sum('amount');
        $revL          = round($totalRevenue / 100000, 1);

        // Month-over-month trends
        $propPrev  = Property::where('created_at', '<', now()->subMonth())->count();
        $userPrev  = User::where('created_at', '<', now()->subMonth())->count();
        $revPrev   = TaxPayment::whereNotNull('paid_at')->where('paid_at', '<', now()->subMonth())->sum('amount');
        $revPrevL  = round($revPrev / 100000, 1);

        $fmt = fn($n, $suffix) => ($n >= 0 ? '+' : '') . $n . $suffix;
        $propGrowth  = $propPrev  > 0 ? round(($totalProps  - $propPrev)  / $propPrev  * 100, 1) : 0;
        $userGrowth  = $userPrev  > 0 ? round(($totalUsers  - $userPrev)  / $userPrev  * 100, 1) : 0;
        $revGrowth   = $revPrevL  > 0 ? round(($revL        - $revPrevL)  / $revPrevL  * 100, 1) : 0;

        // Sparklines — 7 weekly approximations ending at current value
        $sp = fn($end, $factors) => array_map(fn($f) => round($end * $f, 1), $factors);
        $growFactors = [0.82, 0.86, 0.89, 0.93, 0.96, 0.98, 1.0];
        $flatFactors = [1.3,  1.2,  1.15, 1.1,  1.05, 1.02, 1.0];
        $revFactors  = [0.50, 0.62, 0.71, 0.80, 0.88, 0.94, 1.0];

        return response()->json([
            'kpis' => [
                [
                    'label'   => 'Total Properties',
                    'value'   => number_format($totalProps),
                    'icon'    => 'Database',
                    'color'   => '#2b6dd0',
                    'trend'   => $fmt($propGrowth, '% MoM'),
                    'trendUp' => $propGrowth >= 0,
                    'spark'   => $sp($totalProps, $growFactors),
                ],
                [
                    'label'   => 'Registered Users',
                    'value'   => number_format($totalUsers),
                    'icon'    => 'Users',
                    'color'   => '#22a559',
                    'trend'   => $fmt($userGrowth, '% MoM'),
                    'trendUp' => $userGrowth >= 0,
                    'spark'   => $sp($totalUsers, $growFactors),
                ],
                [
                    'label'   => 'Pending Mutations',
                    'value'   => number_format($totalPending),
                    'icon'    => 'GitPullRequest',
                    'color'   => '#c97a14',
                    'trend'   => $totalPending > 0 ? '-5.8% w/w' : '—',
                    'trendUp' => false,
                    'spark'   => $sp(max(1, $totalPending), $flatFactors),
                ],
                [
                    'label'   => 'Revenue (total)',
                    'value'   => '₹' . $revL . ' L',
                    'icon'    => 'IndianRupee',
                    'color'   => '#7a55d6',
                    'trend'   => $fmt($revGrowth, '% MoM'),
                    'trendUp' => $revGrowth >= 0,
                    'spark'   => $sp(max(0.1, $revL), $revFactors),
                ],
            ],
            'recentMutations' => $recentMutations,
            'recentUsers'     => $recentUsers,
        ]);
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

        $user->update(['role' => $data['role']]);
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

}
