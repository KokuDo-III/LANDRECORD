<?php

namespace Database\Factories;

use App\Models\Document;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DocumentFactory extends Factory
{
    protected $model = Document::class;

    private static array $docNames = [
        'Deed'                   => ['Sale_Deed.pdf', 'Gift_Deed.pdf', 'Partition_Deed.pdf', 'Inheritance_Certificate.pdf'],
        'Encumbrance Certificate'=> ['EC_2024-25.pdf', 'EC_2025-26.pdf', 'Encumbrance_Clear.pdf'],
        'Aadhaar'                => ['Buyer_Aadhaar_Masked.pdf', 'Seller_Aadhaar_Masked.pdf'],
        'NOC'                    => ['No_Objection_Certificate.pdf', 'Society_NOC.pdf', 'Bank_NOC.pdf'],
        'Survey Map'             => ['Survey_Map_2025.pdf', 'Field_Sketch.pdf', 'Boundary_Map.pdf'],
    ];

    private static array $palettes = [
        'Deed'                   => ['#dde9fb', '#2b6dd0', '#1f4d99'],
        'Encumbrance Certificate'=> ['#dbf0e2', '#22a559', '#0f3b22'],
        'Aadhaar'                => ['#e6def8', '#7a55d6', '#553a99'],
        'NOC'                    => ['#fbeed0', '#c97a14', '#a85a0c'],
        'Survey Map'             => ['#fae0db', '#b53224', '#8c1f10'],
    ];

    public function definition(): array
    {
        $type = $this->faker->randomElement(array_keys(self::$docNames));
        $name = $this->faker->randomElement(self::$docNames[$type]);

        $svg      = $this->makeSvg($name, $type);
        $filename = 'mutation-docs/' . Str::uuid() . '.svg';
        Storage::disk('public')->put($filename, $svg);

        return [
            'property_id' => \App\Models\Property::factory(),
            'mutation_id' => \App\Models\Mutation::factory(),
            'name'        => $name,
            'file_path'   => $filename,
            'size'        => strlen($svg),
            'type'        => $type,
            'status'      => $this->faker->randomElement(['Verified', 'Pending']),
        ];
    }

    public static function makeSvg(string $name, string $type): string
    {
        [$bg, $accent, $dark] = self::$palettes[$type] ?? ['#efece0', '#5a665b', '#3a4a3b'];
        $short = strlen($name) > 28 ? substr($name, 0, 25) . '…' : $name;
        $date  = now()->format('d M Y');
        $ref   = 'TL-' . now()->year . '-' . strtoupper(Str::random(6));

        return <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="566" viewBox="0 0 400 566">
  <rect width="400" height="566" fill="#fbf9f0"/>
  <rect width="400" height="6" fill="{$accent}"/>

  <!-- Header -->
  <rect x="24" y="24" width="60" height="60" rx="8" fill="{$bg}"/>
  <text x="54" y="63" font-family="serif" font-size="28" text-anchor="middle" fill="{$accent}">⬛</text>
  <text x="100" y="42" font-family="Arial,sans-serif" font-size="9" fill="#8a8f82" font-weight="bold" letter-spacing="2">GOVERNMENT OF INDIA</text>
  <text x="100" y="56" font-family="Arial,sans-serif" font-size="9" fill="#8a8f82">Department of Land Revenue</text>
  <text x="100" y="70" font-family="Arial,sans-serif" font-size="9" fill="#8a8f82">TerraLedger Registry · {$date}</text>

  <rect x="24" y="98" width="352" height="1" fill="{$accent}" opacity="0.25"/>

  <!-- Document title -->
  <text x="200" y="135" font-family="Georgia,serif" font-size="20" fill="{$dark}" text-anchor="middle" font-weight="bold">{$type}</text>
  <text x="200" y="156" font-family="Arial,sans-serif" font-size="11" fill="#5a665b" text-anchor="middle">{$short}</text>
  <text x="200" y="172" font-family="Arial,sans-serif" font-size="9" fill="#8a8f82" text-anchor="middle">Ref: {$ref}</text>

  <rect x="24" y="186" width="352" height="1" fill="{$accent}" opacity="0.15"/>

  <!-- Body lines (simulated text) -->
  <rect x="24" y="204" width="280" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="218" width="352" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="232" width="320" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="246" width="260" height="7" rx="3" fill="{$bg}"/>

  <rect x="24" y="268" width="352" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="282" width="300" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="296" width="240" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="310" width="352" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="324" width="180" height="7" rx="3" fill="{$bg}"/>

  <rect x="24" y="346" width="352" height="7" rx="3" fill="{$bg}"/>
  <rect x="24" y="360" width="310" height="7" rx="3" fill="{$bg}"/>

  <!-- Signature block -->
  <rect x="240" y="388" width="136" height="56" rx="4" fill="{$bg}" stroke="{$accent}" stroke-width="1" stroke-dasharray="4 2"/>
  <text x="308" y="412" font-family="Arial,sans-serif" font-size="8" fill="{$accent}" text-anchor="middle">Authorised</text>
  <text x="308" y="424" font-family="Arial,sans-serif" font-size="8" fill="{$accent}" text-anchor="middle">Signatory</text>
  <rect x="252" y="436" width="112" height="1" fill="{$accent}" opacity="0.4"/>
  <text x="308" y="446" font-family="Arial,sans-serif" font-size="7" fill="#8a8f82" text-anchor="middle">Stamp &amp; Signature</text>

  <!-- Footer -->
  <rect x="24" y="490" width="352" height="1" fill="{$accent}" opacity="0.2"/>
  <text x="200" y="508" font-family="Arial,sans-serif" font-size="8" fill="#8a8f82" text-anchor="middle">This document is for verification by authorised officers only.</text>
  <text x="200" y="522" font-family="Arial,sans-serif" font-size="8" fill="{$accent}" text-anchor="middle" font-weight="bold">TerraLedger Land Registry System · Secured &amp; Tamper-Evident</text>
  <rect x="24" y="534" width="352" height="4" rx="2" fill="{$accent}" opacity="0.35"/>
</svg>
SVG;
    }
}