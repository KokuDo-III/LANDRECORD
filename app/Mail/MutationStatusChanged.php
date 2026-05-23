<?php

namespace App\Mail;

use App\Models\Mutation;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Queue\SerializesModels;

class MutationStatusChanged extends Mailable
{
    use Queueable, SerializesModels;

    public $mutation;

    /**
     * Create a new message instance.
     */
    public function __construct(Mutation $mutation)
    {
        $this->mutation = $mutation;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Mutation Status Changed - ' . $this->mutation->property->uid,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        $uid = $this->mutation->property->uid;
        $status = $this->mutation->stage;
        $citizenName = $this->mutation->toUser ? $this->mutation->toUser->name : 'Citizen';

        return new Content(
            htmlString: "
                <h2>TerraLedger Mutation Update</h2>
                <p>Hello <strong>{$citizenName}</strong>,</p>
                <p>The status of your mutation for property <strong>{$uid}</strong> has been updated to: <strong>{$status}</strong>.</p>
                <p>Thank you,<br>TerraLedger Team</p>
            "
        );
    }
}
