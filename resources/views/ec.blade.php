<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Encumbrance Certificate — {{ $property->uid }}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Times New Roman', serif; background: #f5f0e8; color: #1a1a1a; }

    .page {
      max-width: 794px; margin: 32px auto; background: #fff;
      border: 1px solid #ccc; padding: 48px 56px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
    }

    /* Header */
    .header { text-align: center; border-bottom: 3px double #1a1a1a; padding-bottom: 20px; margin-bottom: 24px; }
    .header .emblem { font-size: 32px; margin-bottom: 8px; }
    .header h1 { font-size: 13px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #555; }
    .header h2 { font-size: 22px; font-weight: 700; margin: 6px 0 4px; letter-spacing: 1px; }
    .header h3 { font-size: 16px; font-weight: 600; color: #333; }

    /* EC number + date */
    .meta { display: flex; justify-content: space-between; font-size: 12px; color: #555;
            margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #ddd; }
    .meta strong { color: #1a1a1a; }

    /* Section */
    .section { margin-bottom: 24px; }
    .section-title { font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;
                     color: #555; border-bottom: 1px solid #e0e0e0; padding-bottom: 6px; margin-bottom: 12px; }

    /* Property info grid */
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 32px; }
    .info-item label { font-size: 11px; color: #888; display: block; margin-bottom: 2px; }
    .info-item span { font-size: 13.5px; font-weight: 600; color: #1a1a1a; }

    /* Table */
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th { background: #f5f0e8; font-weight: 700; text-align: left; padding: 8px 10px;
         border: 1px solid #ccc; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
    td { padding: 8px 10px; border: 1px solid #ddd; vertical-align: top; }
    tr:nth-child(even) td { background: #fafaf8; }
    .nil { color: #888; font-style: italic; }

    /* Status badge */
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .badge-paid { background: #e6f7ee; color: #1a7a40; }
    .badge-due  { background: #fbe8d0; color: #a85a0c; }

    /* Declaration */
    .declaration { background: #f9f7f2; border: 1px solid #ddd; border-radius: 6px;
                   padding: 16px; font-size: 12.5px; line-height: 1.7; color: #333; margin-bottom: 24px; }

    /* Signature */
    .signature { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 32px; }
    .sig-block { text-align: center; }
    .sig-line { border-top: 1px solid #555; width: 180px; margin: 0 auto 6px; padding-top: 6px; }
    .sig-label { font-size: 11px; color: #555; }
    .sig-name { font-size: 12.5px; font-weight: 700; }

    /* QR placeholder */
    .qr-box { width: 72px; height: 72px; border: 1px solid #ccc; display: flex; align-items: center;
              justify-content: center; font-size: 9px; color: #aaa; text-align: center; }

    /* Footer */
    .footer { margin-top: 32px; padding-top: 16px; border-top: 2px double #1a1a1a;
              text-align: center; font-size: 11px; color: #888; line-height: 1.6; }

    /* Print */
    .no-print { text-align: center; padding: 16px; background: #1a1a1a; }
    .no-print button {
      padding: 10px 28px; background: #fff; color: #1a1a1a; border: none;
      border-radius: 6px; font-size: 14px; font-weight: 600; cursor: pointer; margin: 0 6px;
    }
    .no-print a { color: #aaa; font-size: 12px; text-decoration: none; margin-left: 16px; }

    @media print {
      body { background: #fff; }
      .no-print { display: none; }
      .page { margin: 0; border: none; box-shadow: none; padding: 32px 40px; }
    }
  </style>
</head>
<body>

<div class="no-print">
  <button onclick="window.print()">⬇ Print / Save as PDF</button>
  <a href="javascript:history.back()">← Back</a>
</div>

<div class="page">

  <!-- Header -->
  <div class="header">
    <div class="emblem">⚖</div>
    <h1>Government of India — Land Records Department</h1>
    <h2>ENCUMBRANCE CERTIFICATE</h2>
    <h3>TerraLedger — Integrated Land &amp; Property Management System</h3>
  </div>

  <!-- Meta -->
  <div class="meta">
    <div><strong>EC No:</strong> {{ $ecNumber }}</div>
    <div><strong>Issued on:</strong> {{ now()->format('d F Y') }}</div>
    <div><strong>Issued to:</strong> {{ $user->name }}</div>
    <div><strong>Requested by:</strong> {{ $user->email }}</div>
  </div>

  <!-- Property Details -->
  <div class="section">
    <div class="section-title">Property Details</div>
    <div class="info-grid">
      <div class="info-item"><label>Property UID</label><span>{{ $property->uid }}</span></div>
      <div class="info-item"><label>Survey / Plot No.</label><span>{{ $property->survey_number ?? '—' }}</span></div>
      <div class="info-item"><label>Address</label><span>{{ $property->address }}</span></div>
      <div class="info-item"><label>City / Taluk</label><span>{{ $property->city ?? '—' }}</span></div>
      <div class="info-item"><label>Zone</label><span>{{ $property->zone }}</span></div>
      <div class="info-item"><label>Land Use</label><span>{{ $property->land_use }}</span></div>
      <div class="info-item"><label>Area</label><span>{{ $property->area_sqft }} sq.ft</span></div>
      <div class="info-item"><label>Estimated Value</label><span>₹{{ number_format($property->estimated_value) }}</span></div>
      <div class="info-item"><label>Current Owner</label><span>{{ $property->user->name ?? '—' }}</span></div>
      <div class="info-item"><label>Status</label><span>{{ ucfirst($property->status) }}</span></div>
    </div>
  </div>

  <!-- Ownership / Transaction History -->
  <div class="section">
    <div class="section-title">Ownership &amp; Transaction History (Approved Mutations)</div>
    @if($mutations->isEmpty())
      <p class="nil">No approved mutations recorded for this property. Original registration only.</p>
    @else
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Date</th>
            <th>From</th>
            <th>To</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          @foreach($mutations as $i => $m)
          <tr>
            <td>{{ $i + 1 }}</td>
            <td>{{ $m->completed_at ? $m->completed_at->format('d M Y') : '—' }}</td>
            <td>{{ $m->fromUser->name ?? '—' }}</td>
            <td>{{ $m->toUser->name ?? '—' }}</td>
            <td>{{ $m->reason ?? '—' }}</td>
          </tr>
          @endforeach
        </tbody>
      </table>
    @endif
  </div>

  <!-- Tax History -->
  <div class="section">
    <div class="section-title">Property Tax Payment History</div>
    @if($taxes->isEmpty())
      <p class="nil">No tax records found for this property.</p>
    @else
      <table>
        <thead>
          <tr>
            <th>Fiscal Year</th>
            <th>Amount (₹)</th>
            <th>Status</th>
            <th>Paid On</th>
            <th>Receipt No.</th>
          </tr>
        </thead>
        <tbody>
          @foreach($taxes as $t)
          <tr>
            <td>{{ $t->fiscal_year }}</td>
            <td>₹{{ number_format($t->amount) }}</td>
            <td><span class="badge {{ $t->paid_at ? 'badge-paid' : 'badge-due' }}">{{ $t->paid_at ? 'Paid' : 'Due' }}</span></td>
            <td>{{ $t->paid_at ? \Carbon\Carbon::parse($t->paid_at)->format('d M Y') : '—' }}</td>
            <td>{{ $t->receipt_number ?? '—' }}</td>
          </tr>
          @endforeach
        </tbody>
      </table>
    @endif
  </div>

  <!-- Declaration -->
  <div class="declaration">
    It is hereby certified that the above property bearing UID <strong>{{ $property->uid }}</strong> has been
    searched in the records maintained by TerraLedger Land Records Department and the details furnished above
    represent the complete encumbrance history as available in the system records up to the date of issue of
    this certificate. This certificate is issued on the basis of entries in the computerised records only.
  </div>

  <!-- Signature -->
  <div class="signature">
    <div class="qr-box">QR<br/>Verify</div>
    <div class="sig-block">
      <div class="sig-line"></div>
      <div class="sig-name">Authorised Signatory</div>
      <div class="sig-label">Sub-Registrar / TerraLedger System</div>
      <div class="sig-label">Date: {{ now()->format('d F Y') }}</div>
    </div>
  </div>

  <!-- Footer -->
  <div class="footer">
    This is a computer-generated certificate. For verification, visit terraledger.gov.in<br/>
    EC No: {{ $ecNumber }} · Generated: {{ now()->format('d M Y, h:i A') }} · Valid for 6 months from date of issue.
  </div>

</div>

</body>
</html>
