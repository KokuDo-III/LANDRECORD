<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsService
{
    /**
     * Send mutation status SMS notification via MSG91 Flow API.
     *
     * @param string $phone
     * @param string $uid
     * @param string $status
     * @return bool
     */
    public function sendMutationStatusSms(string $phone, string $uid, string $status): bool
    {
        $authKey = env('MSG91_AUTH_KEY');
        $senderId = env('MSG91_SENDER_ID');
        $templateId = env('MSG91_TEMPLATE_ID');

        if (empty($authKey) || empty($templateId)) {
            Log::warning('MSG91 SMS credentials not fully configured in env.');
            return false;
        }

        try {
            // MSG91 v5 Flow API requires phone number in international format
            // Clean dynamic characters from the phone number leaving digits
            $cleanedPhone = preg_replace('/[^0-9]/', '', $phone);

            $payload = [
                'template_id' => $templateId,
                'recipients' => [
                    [
                        'mobiles' => $cleanedPhone,
                        'UID' => $uid,
                        'status' => $status,
                    ]
                ]
            ];

            if (!empty($senderId)) {
                $payload['sender'] = $senderId;
            }

            $response = Http::withHeaders([
                'authkey' => $authKey,
                'content-type' => 'application/json',
                'accept' => 'application/json',
            ])->post('https://control.msg91.com/api/v5/flow/', $payload);

            if ($response->successful()) {
                Log::info("MSG91 SMS status notification successfully sent to {$phone} (property: {$uid}, status: {$status}).");
                return true;
            }

            Log::error("Failed to send MSG91 SMS: " . $response->body());
            return false;
        } catch (\Exception $e) {
            Log::error("MSG91 SMS service exception: " . $e->getMessage());
            return false;
        }
    }
}
