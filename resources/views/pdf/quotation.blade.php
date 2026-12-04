<?php
use App\Support\Money;

$client = $quotation->client;
$items = $quotation->items;
$isGlobal = $quotation->isGlobalPricing();
$showQuantity = ! $isGlobal && $items->contains(fn ($item) => (float) $item->quantity != 1.0);
$taxLabel = 'IVA '.rtrim(rtrim(number_format((float) $quotation->tax_rate, 2, ',', '.'), '0'), ',').'%';
$schedule = $quotation->paymentScheduleBreakdown();
$paymentLabel = $quotation->paymentLabel();
$validityDays = $quotation->validityDays();
$scope = $quotation->scope ?? [];
$conditions = $quotation->conditions ?? [];

$facts = [
    [['Cliente', '<strong>'.e($client->name).'</strong>'.($client->tax_id ? '<br>RUT: '.e($client->tax_id) : '')], ['Proveedor', '<strong>'.e(config('company.name')).'</strong> — RUT '.e(config('company.rut'))]],
    [['Ciudad', e($client->city ?: '—')], ['Dirección', e(config('company.short_address'))]],
    [['Rubro', e($client->industry ?: '—')], ['Giro', e(config('company.short_giro'))]],
];
if ($quotation->technology || $paymentLabel) {
    $facts[] = [['Tecnología', e($quotation->technology ?: '—')], ['Modalidad pago', e($paymentLabel ? ucfirst($paymentLabel) : 'A convenir')]];
}

$footerText = config('company.name').' (RUT '.config('company.rut').') — '.config('company.short_address').' | Cotización '.$quotation->folio.($quotation->title ? ': '.$quotation->title : '');
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>Cotización {{ $quotation->folio }}</title>
    <style>
        @page { margin: 36px 42px 60px 42px; }
        body { font-family: "DejaVu Sans", sans-serif; font-size: 10px; color: #1f2937; line-height: 1.5; }
        .navy { color: #0A2540; }
        table { border-collapse: collapse; }
        .header { width: 100%; }
        .header td { vertical-align: bottom; }
        .header .kicker { font-size: 9px; font-weight: bold; letter-spacing: 1.5px; color: #64748b; text-transform: uppercase; text-align: right; }
        .header .title { font-size: 18px; font-weight: bold; color: #0A2540; text-align: right; line-height: 1.25; margin-top: 2px; }
        .header .meta { font-size: 9.5px; color: #475569; text-align: right; margin-top: 4px; }
        .rule { border-top: 3px solid #0A2540; margin: 14px 0 16px; }
        table.facts { width: 100%; margin-bottom: 14px; }
        table.facts td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; font-size: 9.5px; }
        table.facts td.label { background: #eef2f7; font-weight: bold; color: #0A2540; width: 15%; }
        table.facts td.value { width: 35%; }
        p { margin: 0 0 8px; text-align: justify; }
        h2 { font-size: 13px; color: #0A2540; margin: 16px 0 8px; padding-bottom: 4px; border-bottom: 1.5px solid #0A2540; }
        ul { margin: 0 0 6px 0; padding-left: 16px; }
        li { margin-bottom: 5px; text-align: justify; }
        table.stages { width: 100%; margin-top: 4px; }
        table.stages th { background: #0A2540; color: #fff; padding: 7px 6px; font-size: 9.5px; text-align: left; }
        table.stages td { border: 1px solid #cbd5e1; padding: 6px; font-size: 9.5px; vertical-align: top; }
        table.stages .num { text-align: right; white-space: nowrap; }
        table.stages .center { text-align: center; white-space: nowrap; }
        table.stages tr.total td { background: #eef2f7; font-weight: bold; color: #0A2540; }
        table.stages.compact th, table.stages.compact td { padding: 3.5px 6px; }
        table.stages tr { page-break-inside: avoid; }
        .conditions li { color: #334155; }
        .keep-together { page-break-inside: avoid; }
        .signatures { width: 100%; margin-top: 60px; }
        .signatures td { width: 50%; text-align: center; vertical-align: top; font-size: 9.5px; padding: 0 18px; }
        .signature-line { border-top: 1px solid #1f2937; margin: 0 20px 6px; }
        .footer { position: fixed; bottom: -36px; left: 0; right: 0; border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 8px; color: #64748b; }
    </style>
</head>
<body>
    <div class="footer">{{ $footerText }}</div>

    <table class="header">
        <tr>
            <td style="width: 38%;">
                <img src="{{ $logo }}" style="height: 34px;">
            </td>
            <td style="width: 62%;">
                <div class="kicker">Propuesta comercial N° {{ $quotation->folio }}</div>
                <div class="title">{{ $quotation->displayTitle() }}</div>
                <div class="meta">
                    <strong>Fecha:</strong> {{ $quotation->issue_date->translatedFormat('d \d\e F \d\e Y') }}
                    @if($validityDays !== null)
                        &nbsp;|&nbsp; <strong>Validez:</strong> {{ $validityDays }} días
                    @endif
                </div>
            </td>
        </tr>
    </table>

    <div class="rule"></div>

    <table class="facts">
        @foreach($facts as $row)
            <tr>
                @foreach($row as [$label, $value])
                    <td class="label">{{ $label }}:</td>
                    <td class="value">{!! $value !!}</td>
                @endforeach
            </tr>
        @endforeach
    </table>

    <p>{!! nl2br(e($quotation->displayIntroduction())) !!}</p>

    @if(count($scope) > 0)
        <h2>Detalle del Trabajo a Realizar</h2>
        <ul>
            @foreach($scope as $entry)
                <li><strong>{{ $entry['title'] }}</strong>@if(filled($entry['description'] ?? null)): {{ $entry['description'] }}@endif</li>
            @endforeach
        </ul>
    @endif

    <h2>Inversión y Plazos de Ejecución</h2>

    @if($items->isNotEmpty())
        <table class="stages">
            <thead>
                <tr>
                    <th style="width: 12%;">Etapa</th>
                    <th>Descripción de Entregables</th>
                    <th class="center" style="width: 10%;">Plazo</th>
                    @if($showQuantity)
                        <th class="center" style="width: 7%;">Cant.</th>
                    @endif
                    @unless($isGlobal)
                        <th class="num" style="width: 12%;">Neto</th>
                        <th class="num" style="width: 11%;">{{ $taxLabel }}</th>
                        <th class="num" style="width: 12%;">Total</th>
                    @endunless
                </tr>
            </thead>
            <tbody>
                @foreach($items as $index => $item)
                    <tr>
                        <td><strong>{{ $item->title ?: 'Etapa '.($index + 1) }}</strong></td>
                        <td>{!! nl2br(e($item->description)) !!}</td>
                        <td class="center">{{ $item->duration ?: '—' }}</td>
                        @if($showQuantity)
                            <td class="center">{{ rtrim(rtrim(number_format((float) $item->quantity, 2, ',', '.'), '0'), ',') }}</td>
                        @endif
                        @unless($isGlobal)
                            <td class="num">{{ Money::clp($item->subtotal) }}</td>
                            <td class="num">{{ Money::clp($item->tax_amount) }}</td>
                            <td class="num">{{ Money::clp($item->total) }}</td>
                        @endunless
                    </tr>
                @endforeach

                @unless($isGlobal)
                    <tr class="total">
                        <td colspan="2">TOTAL {{ mb_strtoupper($quotation->title ?: 'cotización '.$quotation->folio) }}</td>
                        <td class="center">{{ $quotation->delivery_time ?: '' }}</td>
                        @if($showQuantity)
                            <td></td>
                        @endif
                        <td class="num">{{ Money::clp($quotation->subtotal) }}</td>
                        <td class="num">{{ Money::clp($quotation->tax_amount) }}</td>
                        <td class="num">{{ Money::clp($quotation->total) }}</td>
                    </tr>
                @endunless
            </tbody>
        </table>
    @endif

    @if($isGlobal || $items->isEmpty())
        <table class="stages" style="margin-top: 10px;">
            <thead>
                <tr>
                    <th>Concepto</th>
                    <th class="center" style="width: 14%;">Plazo</th>
                    <th class="num" style="width: 15%;">Neto</th>
                    <th class="num" style="width: 13%;">{{ $taxLabel }}</th>
                    <th class="num" style="width: 15%;">Total</th>
                </tr>
            </thead>
            <tbody>
                <tr class="total">
                    <td>VALOR TOTAL DEL PROYECTO{{ $quotation->title ? ' — '.mb_strtoupper($quotation->title) : '' }}</td>
                    <td class="center">{{ $quotation->delivery_time ?: '—' }}</td>
                    <td class="num">{{ Money::clp($quotation->subtotal) }}</td>
                    <td class="num">{{ Money::clp($quotation->tax_amount) }}</td>
                    <td class="num">{{ Money::clp($quotation->total) }}</td>
                </tr>
            </tbody>
        </table>
    @endif

    @if(count($schedule) > 0)
        <div>
            <h2>Forma de Pago{{ $quotation->paymentLabel() ? ' — '.$quotation->paymentLabel() : '' }}</h2>
            <table class="stages compact">
                <thead>
                    <tr>
                        <th style="width: 8%;">N°</th>
                        <th>Cuota</th>
                        <th class="num" style="width: 18%;">Neto</th>
                        <th class="num" style="width: 16%;">{{ $taxLabel }}</th>
                        <th class="num" style="width: 18%;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($schedule as $row)
                        <tr>
                            <td class="center">{{ $row['number'] }}</td>
                            <td>{{ $row['label'] }}</td>
                            <td class="num">{{ Money::clp($row['net']) }}</td>
                            <td class="num">{{ Money::clp($row['tax']) }}</td>
                            <td class="num">{{ Money::clp($row['total']) }}</td>
                        </tr>
                    @endforeach
                    <tr class="total">
                        <td colspan="2">TOTAL ({{ count($schedule) }} {{ count($schedule) === 1 ? 'cuota' : 'cuotas' }})</td>
                        <td class="num">{{ Money::clp(array_sum(array_column($schedule, 'net'))) }}</td>
                        <td class="num">{{ Money::clp(array_sum(array_column($schedule, 'tax'))) }}</td>
                        <td class="num">{{ Money::clp(array_sum(array_column($schedule, 'total'))) }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    @endif

    @if(count($conditions) > 0)
        <div class="keep-together">
            <h2>Condiciones Comerciales</h2>
            <ul class="conditions">
                @foreach($conditions as $entry)
                    <li><strong>{{ $entry['title'] }}</strong>@if(filled($entry['description'] ?? null)): {{ $entry['description'] }}@endif</li>
                @endforeach
            </ul>
        </div>
    @endif

    <table class="signatures" style="page-break-inside: avoid;">
        <tr>
            <td>
                <div class="signature-line"></div>
                <strong>{{ config('company.name') }}</strong><br>
                RUT {{ config('company.rut') }}<br>
                {{ config('company.short_address') }}
            </td>
            <td>
                <div class="signature-line"></div>
                <strong>{{ $client->name }}</strong><br>
                @if($client->tax_id)RUT {{ $client->tax_id }}@endif{{ $client->city ? ' — '.$client->city : '' }}
                @if($client->legal_representative_name)
                    <br>{{ $client->legal_representative_name }}
                @endif
            </td>
        </tr>
    </table>
</body>
</html>
