import { formatCurrency } from '@/lib/currency';
import {
    paymentSchedule,
    paymentScheduleBreakdown,
    PAYMENT_TEMPLATE_OPTIONS,
    sumBreakdowns,
} from '@/lib/quotation-math';
import type { Quotation } from '@/types/models';

function SectionTitle({ children }: { children: string }) {
    return (
        <h3 className="border-b border-slate-200 pb-2 text-base font-semibold text-[#0A2540] dark:border-slate-800 dark:text-blue-300">
            {children}
        </h3>
    );
}

export function quotationIntroduction(quotation: Quotation): string {
    return (
        quotation.introduction ||
        `Estimado equipo de ${quotation.client.name}, presentamos el detalle técnico y económico de nuestra propuesta${quotation.title ? ` para ${quotation.title}` : ''}.`
    );
}

/**
 * Cuerpo de la cotización (alcance, etapas, inversión, forma de pago y condiciones),
 * igual al orden del PDF. Lo usan la vista interna y la página pública de aprobación.
 */
export default function QuotationDetails({
    quotation,
}: {
    quotation: Quotation;
}) {
    const isGlobal = quotation.pricing_mode === 'global';
    const paymentLabel = PAYMENT_TEMPLATE_OPTIONS.find(
        (option) => option.value === quotation.payment_template,
    )?.label;
    const schedule = paymentScheduleBreakdown(
        paymentSchedule(
            parseFloat(quotation.total),
            quotation.payment_template,
            quotation.installments_count,
        ),
        parseFloat(quotation.subtotal),
        parseFloat(quotation.total),
    );
    const scheduleTotals = sumBreakdowns(schedule);
    const taxLabel = `IVA ${parseFloat(quotation.tax_rate)}%`;

    const facts = [
        { label: 'RUT cliente', value: quotation.client.tax_id },
        { label: 'Ciudad', value: quotation.client.city },
        { label: 'Rubro', value: quotation.client.industry },
        { label: 'Tecnología', value: quotation.technology },
        { label: 'Plazo total', value: quotation.delivery_time },
        { label: 'Forma de pago', value: paymentLabel },
    ].filter((fact) => fact.value);

    return (
        <div className="space-y-6">
            {facts.length > 0 && (
                <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800/80 dark:bg-slate-900/40">
                    {facts.map((fact) => (
                        <div key={fact.label}>
                            <dt className="text-xs text-muted-foreground">
                                {fact.label}
                            </dt>
                            <dd className="font-medium">{fact.value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <p className="text-sm leading-relaxed whitespace-pre-line">
                {quotationIntroduction(quotation)}
            </p>

            {quotation.scope && quotation.scope.length > 0 && (
                <section className="space-y-3">
                    <SectionTitle>Detalle del trabajo a realizar</SectionTitle>
                    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                        {quotation.scope.map((entry, index) => (
                            <li key={index}>
                                <strong>{entry.title}</strong>
                                {entry.description && (
                                    <>: {entry.description}</>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="space-y-3">
                <SectionTitle>Inversión y plazos de ejecución</SectionTitle>

                {/* Mobile */}
                <div className="space-y-3 sm:hidden">
                    {quotation.items.map((item, index) => (
                        <div
                            key={item.id}
                            className="space-y-1.5 rounded-xl border border-slate-200/80 p-3 text-sm dark:border-slate-800/80"
                        >
                            <div className="flex justify-between gap-2">
                                <strong>
                                    {item.title || `Etapa ${index + 1}`}
                                </strong>
                                {item.duration && (
                                    <span className="text-xs text-muted-foreground">
                                        {item.duration}
                                    </span>
                                )}
                            </div>
                            <p className="whitespace-pre-line text-muted-foreground">
                                {item.description}
                            </p>
                            {!isGlobal && (
                                <div className="flex justify-between border-t border-border/50 pt-1.5 font-semibold">
                                    <span>Total</span>
                                    <span>{formatCurrency(item.total)}</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Desktop */}
                <div className="hidden overflow-hidden rounded-xl border border-slate-200/80 sm:block dark:border-slate-800/80">
                    <table className="w-full text-sm">
                        <thead className="bg-[#0A2540] text-left text-xs text-white">
                            <tr>
                                <th className="px-3 py-2.5 font-semibold">
                                    Etapa
                                </th>
                                <th className="px-3 py-2.5 font-semibold">
                                    Entregables
                                </th>
                                <th className="px-3 py-2.5 font-semibold">
                                    Plazo
                                </th>
                                {!isGlobal && (
                                    <>
                                        <th className="px-3 py-2.5 text-right font-semibold">
                                            Neto
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-semibold">
                                            {taxLabel}
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-semibold">
                                            Total
                                        </th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {quotation.items.map((item, index) => (
                                <tr
                                    key={item.id}
                                    className="border-t border-slate-100 align-top dark:border-slate-800"
                                >
                                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap">
                                        {item.title || `Etapa ${index + 1}`}
                                    </td>
                                    <td className="px-3 py-2.5 whitespace-pre-line">
                                        {item.description}
                                    </td>
                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                        {item.duration || '—'}
                                    </td>
                                    {!isGlobal && (
                                        <>
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                {formatCurrency(item.subtotal)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                {formatCurrency(
                                                    item.tax_amount,
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                                                {formatCurrency(item.total)}
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="ml-auto max-w-xs space-y-1 text-sm">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Neto</span>
                        <span>{formatCurrency(quotation.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">
                            {taxLabel}
                        </span>
                        <span>{formatCurrency(quotation.tax_amount)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-1 text-base font-semibold">
                        <span>
                            {isGlobal ? 'Valor total del proyecto' : 'Total'}
                        </span>
                        <span>{formatCurrency(quotation.total)}</span>
                    </div>
                </div>

                {schedule.length > 0 && (
                    <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-[#0A2540] dark:text-blue-300">
                            Forma de pago
                            {paymentLabel && (
                                <span className="font-normal text-muted-foreground">
                                    {' '}
                                    · {paymentLabel}
                                    {quotation.payment_template ===
                                        'installments' &&
                                        ` (${schedule.length})`}
                                </span>
                            )}
                        </h4>
                        <div className="overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                            <table className="w-full text-sm">
                                <thead className="bg-[#0A2540] text-xs text-white">
                                    <tr>
                                        <th className="w-12 px-3 py-2 text-center font-semibold">
                                            N°
                                        </th>
                                        <th className="px-3 py-2 text-left font-semibold">
                                            Cuota
                                        </th>
                                        <th className="hidden px-3 py-2 text-right font-semibold sm:table-cell">
                                            Neto
                                        </th>
                                        <th className="hidden px-3 py-2 text-right font-semibold sm:table-cell">
                                            {taxLabel}
                                        </th>
                                        <th className="px-3 py-2 text-right font-semibold">
                                            Total
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {schedule.map((row) => (
                                        <tr key={row.number}>
                                            <td className="px-3 py-1.5 text-center text-muted-foreground tabular-nums">
                                                {row.number}
                                            </td>
                                            <td className="px-3 py-1.5">
                                                {row.label}
                                            </td>
                                            <td className="hidden px-3 py-1.5 text-right tabular-nums sm:table-cell">
                                                {formatCurrency(row.net)}
                                            </td>
                                            <td className="hidden px-3 py-1.5 text-right tabular-nums sm:table-cell">
                                                {formatCurrency(row.tax)}
                                            </td>
                                            <td className="px-3 py-1.5 text-right font-medium tabular-nums">
                                                {formatCurrency(row.total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="bg-slate-50 font-semibold text-[#0A2540] dark:bg-slate-900/50 dark:text-blue-300">
                                    <tr>
                                        <td className="px-3 py-2" colSpan={2}>
                                            Total ({schedule.length}{' '}
                                            {schedule.length === 1
                                                ? 'cuota'
                                                : 'cuotas'}
                                            )
                                        </td>
                                        <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">
                                            {formatCurrency(scheduleTotals.net)}
                                        </td>
                                        <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">
                                            {formatCurrency(scheduleTotals.tax)}
                                        </td>
                                        <td className="px-3 py-2 text-right tabular-nums">
                                            {formatCurrency(
                                                scheduleTotals.total,
                                            )}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        <p className="text-xs text-muted-foreground sm:hidden">
                            Montos con IVA incluido.
                        </p>
                    </div>
                )}
            </section>

            {quotation.conditions && quotation.conditions.length > 0 && (
                <section className="space-y-3">
                    <SectionTitle>Condiciones comerciales</SectionTitle>
                    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                        {quotation.conditions.map((entry, index) => (
                            <li key={index}>
                                <strong className="text-foreground">
                                    {entry.title}
                                </strong>
                                {entry.description && (
                                    <>: {entry.description}</>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
