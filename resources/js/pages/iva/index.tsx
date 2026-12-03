import { Head, Link, router } from '@inertiajs/react';
import { Info, Landmark, Receipt, Wallet } from 'lucide-react';
import Heading from '@/components/heading';
import { Card } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import { show as showContract } from '@/routes/contratos';
import { index as ivaIndex } from '@/routes/iva';
import type { BreadcrumbItem } from '@/types';

type Amounts = { total: number; net: number; tax: number };

type MonthRow = Amounts & { month: number; label: string; count: number };

type PaymentRow = Amounts & {
    id: number;
    paid_at: string | null;
    label: string;
    payment_method: string | null;
    client: string | null;
    contract_id: number | null;
    contract_number: string | null;
    quotation_folio: string | null;
};

type Props = {
    year: number;
    month: number;
    years: number[];
    months: MonthRow[];
    totals: Amounts & { count: number };
    payments: PaymentRow[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'IVA y Neto', href: ivaIndex() },
];

const HEAD =
    'py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500';

export default function IvaIndex({
    year,
    month,
    years,
    months,
    totals,
    payments,
}: Props) {
    const selected = month ? months.find((m) => m.month === month) : null;
    const periodLabel = selected ? `${selected.label} ${year}` : `Año ${year}`;
    const periodAmounts: Amounts = selected ?? totals;

    function go(next: { year?: number; month?: number }) {
        router.get(
            ivaIndex().url,
            { year: next.year ?? year, month: next.month ?? month },
            { preserveState: true, replace: true },
        );
    }

    return (
        <>
            <Head title="IVA y Neto" />

            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="IVA y Neto"
                        description="De lo que se ha cobrado: cuánto queda para la empresa (neto) y cuánto IVA hay que pagar"
                    />
                    <div className="flex flex-wrap gap-2">
                        <Select
                            value={String(year)}
                            onValueChange={(v) =>
                                go({ year: Number(v), month: 0 })
                            }
                        >
                            <SelectTrigger className="w-28 bg-card">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {years.map((y) => (
                                    <SelectItem key={y} value={String(y)}>
                                        {y}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            value={String(month)}
                            onValueChange={(v) => go({ month: Number(v) })}
                        >
                            <SelectTrigger className="w-40 bg-card">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="0">Todo el año</SelectItem>
                                {months.map((m) => (
                                    <SelectItem
                                        key={m.month}
                                        value={String(m.month)}
                                    >
                                        {m.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Totales del período elegido */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <SummaryCard
                        title={`Cobrado · ${periodLabel}`}
                        value={periodAmounts.total}
                        hint="Lo que entró, con IVA incluido"
                        icon={<Receipt className="h-5 w-5" />}
                        iconClass="from-slate-600 to-slate-800"
                    />
                    <SummaryCard
                        title={`Neto · ${periodLabel}`}
                        value={periodAmounts.net}
                        hint="Lo que queda para la empresa"
                        icon={<Wallet className="h-5 w-5" />}
                        iconClass="from-emerald-500 to-teal-600"
                        valueClass="text-emerald-600 dark:text-emerald-400"
                    />
                    <SummaryCard
                        title={`IVA a pagar · ${periodLabel}`}
                        value={periodAmounts.tax}
                        hint={
                            selected
                                ? 'Se declara en el F29 del mes siguiente'
                                : 'Suma del IVA de los meses del año'
                        }
                        icon={<Landmark className="h-5 w-5" />}
                        iconClass="from-amber-500 to-orange-600"
                        valueClass="text-amber-600 dark:text-amber-400"
                    />
                </div>

                {/* Resumen por mes */}
                <section className="space-y-3">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Resumen por mes · {year}
                    </h2>
                    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs dark:border-slate-800/80">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                    <TableHead className={HEAD}>Mes</TableHead>
                                    <TableHead
                                        className={cn(
                                            HEAD,
                                            'hidden text-right sm:table-cell',
                                        )}
                                    >
                                        Pagos
                                    </TableHead>
                                    <TableHead
                                        className={cn(
                                            HEAD,
                                            'hidden text-right sm:table-cell',
                                        )}
                                    >
                                        Cobrado
                                    </TableHead>
                                    <TableHead
                                        className={cn(HEAD, 'text-right')}
                                    >
                                        Neto
                                    </TableHead>
                                    <TableHead
                                        className={cn(HEAD, 'text-right')}
                                    >
                                        IVA
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {months.map((m) => (
                                    <TableRow
                                        key={m.month}
                                        onClick={() => go({ month: m.month })}
                                        className={cn(
                                            'cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50',
                                            m.month === month &&
                                                'bg-slate-100/80 dark:bg-slate-800/60',
                                            m.count === 0 && 'text-slate-400',
                                        )}
                                    >
                                        <TableCell className="font-medium">
                                            {m.label}
                                        </TableCell>
                                        <TableCell className="hidden text-right sm:table-cell">
                                            {m.count || '—'}
                                        </TableCell>
                                        <TableCell className="hidden text-right sm:table-cell">
                                            {m.count
                                                ? formatCurrency(m.total)
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="text-right font-medium text-emerald-700 dark:text-emerald-400">
                                            {m.count
                                                ? formatCurrency(m.net)
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="text-right font-medium text-amber-700 dark:text-amber-400">
                                            {m.count
                                                ? formatCurrency(m.tax)
                                                : '—'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                            <TableFooter>
                                <TableRow className="font-semibold">
                                    <TableCell>Total {year}</TableCell>
                                    <TableCell className="hidden text-right sm:table-cell">
                                        {totals.count}
                                    </TableCell>
                                    <TableCell className="hidden text-right sm:table-cell">
                                        {formatCurrency(totals.total)}
                                    </TableCell>
                                    <TableCell className="text-right text-emerald-700 dark:text-emerald-400">
                                        {formatCurrency(totals.net)}
                                    </TableCell>
                                    <TableCell className="text-right text-amber-700 dark:text-amber-400">
                                        {formatCurrency(totals.tax)}
                                    </TableCell>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </div>
                    <p className="text-xs text-slate-500">
                        Toca un mes para ver el detalle de sus pagos.
                    </p>
                </section>

                {/* Detalle de pagos del período */}
                <section className="space-y-3">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Pagos recibidos · {periodLabel}
                    </h2>

                    {payments.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200/80 bg-card p-8 text-center text-sm text-slate-500 dark:border-slate-800/80">
                            No hay pagos recibidos en este período.
                        </div>
                    ) : (
                        <>
                            {/* Escritorio: tabla */}
                            <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs lg:block dark:border-slate-800/80">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                            <TableHead className={HEAD}>
                                                Fecha
                                            </TableHead>
                                            <TableHead className={HEAD}>
                                                Cliente
                                            </TableHead>
                                            <TableHead className={HEAD}>
                                                Concepto
                                            </TableHead>
                                            <TableHead
                                                className={cn(
                                                    HEAD,
                                                    'text-right',
                                                )}
                                            >
                                                Cobrado
                                            </TableHead>
                                            <TableHead
                                                className={cn(
                                                    HEAD,
                                                    'text-right',
                                                )}
                                            >
                                                Neto
                                            </TableHead>
                                            <TableHead
                                                className={cn(
                                                    HEAD,
                                                    'text-right',
                                                )}
                                            >
                                                IVA
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {payments.map((p) => (
                                            <TableRow key={p.id}>
                                                <TableCell className="text-xs text-slate-500">
                                                    {formatDate(p.paid_at)}
                                                </TableCell>
                                                <TableCell className="min-w-36 font-medium whitespace-normal">
                                                    {p.client ?? 'Sin cliente'}
                                                    <ContractLink payment={p} />
                                                </TableCell>
                                                <TableCell className="min-w-40 whitespace-normal text-slate-600 dark:text-slate-300">
                                                    {p.label}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatCurrency(p.total)}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-emerald-700 dark:text-emerald-400">
                                                    {formatCurrency(p.net)}
                                                </TableCell>
                                                <TableCell className="text-right font-medium text-amber-700 dark:text-amber-400">
                                                    {formatCurrency(p.tax)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Celular y tablet: tarjetas */}
                            <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                                {payments.map((p) => (
                                    <div
                                        key={p.id}
                                        className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {p.client ?? 'Sin cliente'}
                                                </p>
                                                <p className="text-sm text-slate-600 dark:text-slate-300">
                                                    {p.label}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {formatDate(p.paid_at)}
                                                    <ContractLink
                                                        payment={p}
                                                        inline
                                                    />
                                                </p>
                                            </div>
                                            <p className="shrink-0 font-semibold">
                                                {formatCurrency(p.total)}
                                            </p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800/60">
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Neto
                                                </p>
                                                <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                                                    {formatCurrency(p.net)}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-slate-500">
                                                    IVA
                                                </p>
                                                <p className="font-semibold text-amber-700 dark:text-amber-400">
                                                    {formatCurrency(p.tax)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </section>

                <div className="flex gap-3 rounded-2xl border border-blue-200/70 bg-blue-50/60 p-4 text-sm text-slate-600 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-300">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <p>
                        Se calcula sobre los <strong>pagos recibidos</strong>{' '}
                        (por fecha de pago), separando el neto y el IVA según la
                        cotización de cada contrato. Es una referencia: el IVA a
                        declarar en el F29 se basa en las facturas emitidas y se
                        le descuenta el IVA de las compras (crédito fiscal), que
                        este sistema no registra.
                    </p>
                </div>
            </div>
        </>
    );
}

IvaIndex.layout = { breadcrumbs };

function SummaryCard({
    title,
    value,
    hint,
    icon,
    iconClass,
    valueClass,
}: {
    title: string;
    value: number;
    hint: string;
    icon: React.ReactNode;
    iconClass: string;
    valueClass?: string;
}) {
    return (
        <Card className="relative overflow-hidden border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {title}
                </span>
                <div
                    className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-xs',
                        iconClass,
                    )}
                >
                    {icon}
                </div>
            </div>
            <p
                className={cn(
                    'mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100',
                    valueClass,
                )}
            >
                {formatCurrency(value)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{hint}</p>
        </Card>
    );
}

function ContractLink({
    payment,
    inline = false,
}: {
    payment: PaymentRow;
    inline?: boolean;
}) {
    if (!payment.contract_id) {
        return null;
    }

    return (
        <Link
            href={showContract(payment.contract_id)}
            className={cn(
                'text-xs font-normal text-slate-400 hover:underline',
                inline ? 'ml-2' : 'block',
            )}
        >
            {payment.contract_number}
            {payment.quotation_folio ? ` · ${payment.quotation_folio}` : ''}
        </Link>
    );
}
