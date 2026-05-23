<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Mutation;
use App\Models\Property;
use App\Models\AuditLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Http;
use App\Mail\MutationStatusChanged;
use Tests\TestCase;

class MutationNotificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Prevent AuditLog from attempting database writes during testing
        AuditLog::saving(function ($model) {
            return false;
        });
    }

    public function test_mutation_advance_sends_email_and_sms()
    {
        Mail::fake();
        Http::fake([
            'https://control.msg91.com/*' => Http::response(['success' => true], 200)
        ]);

        $officer = User::factory()->create(['role' => 'officer']);
        $fromUser = User::factory()->create(['phone' => '919876543210']);
        $toUser = User::factory()->create(['email' => 'citizen@example.com', 'phone' => '919999999999']);
        $property = Property::factory()->create(['user_id' => $fromUser->id, 'uid' => 'PROP-12345']);

        $mutation = Mutation::create([
            'property_id' => $property->id,
            'from_user_id' => $fromUser->id,
            'to_user_id' => $toUser->id,
            'stage' => 'Pending Review',
            'priority' => 'medium',
            'filed_at' => now(),
        ]);

        // Trigger advance mutation
        $response = $this->actingAs($officer)->patchJson("/api/mutations/{$mutation->id}/stage", [
            'action' => 'advance'
        ]);

        $response->assertStatus(200);

        // Verify Email Sent
        Mail::assertSent(MutationStatusChanged::class, function ($mail) use ($toUser, $property) {
            return $mail->hasTo($toUser->email) &&
                   $mail->mutation->property->uid === 'PROP-12345' &&
                   $mail->mutation->stage === 'Document Verification';
        });

        // Verify SMS Sent
        Http::assertSent(function ($request) use ($toUser) {
            return $request->url() === 'https://control.msg91.com/api/v5/flow/' &&
                   $request['template_id'] === env('MSG91_TEMPLATE_ID') &&
                   $request['recipients'][0]['mobiles'] === '919999999999' &&
                   $request['recipients'][0]['UID'] === 'PROP-12345' &&
                   $request['recipients'][0]['status'] === 'Document Verification';
        });
    }

    public function test_mutation_reject_sends_email_and_sms()
    {
        Mail::fake();
        Http::fake([
            'https://control.msg91.com/*' => Http::response(['success' => true], 200)
        ]);

        $officer = User::factory()->create(['role' => 'officer']);
        $fromUser = User::factory()->create(['phone' => '919876543210']);
        $toUser = User::factory()->create(['email' => 'citizen@example.com', 'phone' => '919999999999']);
        $property = Property::factory()->create(['user_id' => $fromUser->id, 'uid' => 'PROP-67890']);

        $mutation = Mutation::create([
            'property_id' => $property->id,
            'from_user_id' => $fromUser->id,
            'to_user_id' => $toUser->id,
            'stage' => 'Pending Review',
            'priority' => 'medium',
            'filed_at' => now(),
        ]);

        // Trigger reject mutation
        $response = $this->actingAs($officer)->patchJson("/api/mutations/{$mutation->id}/stage", [
            'action' => 'reject'
        ]);

        $response->assertStatus(200);

        // Verify Email Sent
        Mail::assertSent(MutationStatusChanged::class, function ($mail) use ($toUser) {
            return $mail->hasTo($toUser->email) &&
                   $mail->mutation->property->uid === 'PROP-67890' &&
                   $mail->mutation->stage === 'Rejected';
        });

        // Verify SMS Sent
        Http::assertSent(function ($request) {
            return $request->url() === 'https://control.msg91.com/api/v5/flow/' &&
                   $request['recipients'][0]['mobiles'] === '919999999999' &&
                   $request['recipients'][0]['UID'] === 'PROP-67890' &&
                   $request['recipients'][0]['status'] === 'Rejected';
        });
    }
}
