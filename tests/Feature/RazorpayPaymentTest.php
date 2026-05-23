<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\TaxPayment;
use App\Models\Property;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Mockery;

class RazorpayPaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Prevent AuditLog from attempting database writes during testing
        \App\Models\AuditLog::saving(function ($model) {
            return false;
        });
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    public function test_auth_failures_return_401()
    {
        $response = $this->postJson('/api/create-order', ['tax_payment_id' => 1]);
        $response->assertStatus(401);

        $response = $this->postJson('/api/verify-payment', []);
        $response->assertStatus(401);
    }

    public function test_create_order_validation_rules()
    {
        $user = User::factory()->create();

        // Missing tax_payment_id
        $response = $this->actingAs($user)->postJson('/api/create-order', []);
        $response->assertStatus(400);

        // Non-existent tax_payment_id
        $response = $this->actingAs($user)->postJson('/api/create-order', ['tax_payment_id' => 9999]);
        $response->assertStatus(400);
    }

    public function test_create_order_amount_less_than_100_paise()
    {
        $user = User::factory()->create();
        $property = Property::factory()->create(['user_id' => $user->id]);
        
        // 0.50 Rupees = 50 paise (less than 100 paise)
        $taxPayment = TaxPayment::factory()->create([
            'user_id' => $user->id,
            'property_id' => $property->id,
            'amount' => 0.50,
            'paid_at' => null,
        ]);

        $response = $this->actingAs($user)->postJson('/api/create-order', [
            'tax_payment_id' => $taxPayment->id,
        ]);

        $response->assertStatus(400);
        $response->assertJsonFragment(['message' => 'Amount must be at least 100 paise (1 INR)']);
    }

    public function test_create_order_success_with_mocked_razorpay()
    {
        $user = User::factory()->create();
        $property = Property::factory()->create(['user_id' => $user->id]);
        $taxPayment = TaxPayment::factory()->create([
            'user_id' => $user->id,
            'property_id' => $property->id,
            'amount' => 15.00, // 1500 paise
            'paid_at' => null,
        ]);

        // Mock Razorpay API and bind to container
        $razorpayApiMock = Mockery::mock(\Razorpay\Api\Api::class);
        $orderMock = Mockery::mock();
        
        // Set dynamic property directly on standard mock
        $razorpayApiMock->order = $orderMock;

        $orderMock->shouldReceive('create')
            ->once()
            ->with([
                'receipt' => 'tax_pay_' . $taxPayment->id,
                'amount' => 1500,
                'currency' => 'INR',
            ])
            ->andReturn([
                'id' => 'order_test_123',
                'amount' => 1500,
                'currency' => 'INR',
            ]);

        $this->app->instance(\Razorpay\Api\Api::class, $razorpayApiMock);

        $response = $this->actingAs($user)->postJson('/api/create-order', [
            'tax_payment_id' => $taxPayment->id,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'order_id' => 'order_test_123',
            'amount' => 1500,
            'currency' => 'INR',
        ]);
    }

    public function test_verify_payment_missing_fields_returns_400()
    {
        $user = User::factory()->create();
        $response = $this->actingAs($user)->postJson('/api/verify-payment', [
            'razorpay_payment_id' => 'pay_123',
        ]);
        $response->assertStatus(400);
    }

    public function test_verify_payment_signature_mismatch_returns_400()
    {
        $user = User::factory()->create();
        $property = Property::factory()->create(['user_id' => $user->id]);
        $taxPayment = TaxPayment::factory()->create([
            'user_id' => $user->id,
            'property_id' => $property->id,
            'amount' => 15.00,
            'paid_at' => null,
        ]);

        $response = $this->actingAs($user)->postJson('/api/verify-payment', [
            'razorpay_payment_id' => 'pay_123',
            'razorpay_order_id' => 'order_123',
            'razorpay_signature' => 'invalid_signature',
            'tax_payment_id' => $taxPayment->id,
        ]);

        $response->assertStatus(400);
        $response->assertJsonFragment(['message' => 'Signature mismatch']);
        
        $taxPayment->refresh();
        $this->assertNull($taxPayment->paid_at);
    }

    public function test_verify_payment_success()
    {
        $user = User::factory()->create();
        $property = Property::factory()->create(['user_id' => $user->id]);
        $taxPayment = TaxPayment::factory()->create([
            'user_id' => $user->id,
            'property_id' => $property->id,
            'amount' => 15.00,
            'paid_at' => null,
        ]);

        $orderId = 'order_test_123';
        $paymentId = 'pay_test_123';
        $keySecret = env('RAZORPAY_KEY_SECRET', 'vSRYHSssqb9ZlYOpG9lMr9rb');
        
        $signature = hash_hmac('sha256', $orderId . '|' . $paymentId, $keySecret);

        $response = $this->actingAs($user)->postJson('/api/verify-payment', [
            'razorpay_payment_id' => $paymentId,
            'razorpay_order_id' => $orderId,
            'razorpay_signature' => $signature,
            'tax_payment_id' => $taxPayment->id,
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure(['success', 'receipt_number', 'paid_at']);
        
        $taxPayment->refresh();
        $this->assertNotNull($taxPayment->paid_at);
    }
}
