import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CalendarClock,
    CheckCircle2,
    FileText,
    Info,
    Landmark,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { InvoiceButton } from '@/components/payment-plan-dialogs';
import { StatCardsSkeleton, TableSkeleton } from '@/components/skeletons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { formatCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/date';
import { cn } from '@/lib/utils';
import { show as showContract } from '@/routes/contratos';
import { index as ivaIndex, period as updatePeriod } from '@/routes/iva';
import type { BreadcrumbItem } from '@/types';

type Amounts = { total: number; net: number; tax: number };

type F29Status = 'paid' | 'pending' | 'overdue' | null;

type MonthRow = Amounts & {
    month: number;
    label: string;
    count: number;
    postponed_months: number;
    f29_due: string;
    f29_paid_at: string | null;
    f29_status: F29Status;
    days_left: number;
};

/** Lo mínimo para ajustar un mes: postergación y pago del F29. */
type PeriodRef = {
    year: number;
    month: number;
    label: string;
    tax: number;
    postponed_months: number;
    f29_paid_at: string | null;
};

type OverdueRow = {
    year: number;
    month: number;
    label: string;
    tax: number;
    postponed_months: number;
    due_date: string;
};

type PaymentRow = Amounts & {
    id: number;
    label: string;
    status: 'paid' | 'pending';
    paid_at: string | null;
    payment_method: string | null;
    invoice_number: string | null;
    invoice_date: string | null;
    month: number | null;
    client: string | null;
    contract_id: number | null;
    contract_number: string | null;
    quotation_folio: string | null;
};

type NextF29 = Amounts & {
    periods: {
        label: string;
        postponed_months: number;
        count: number;
        tax: number;
    }[];
    period_year: number;
    period_month: number;
    due_date: string;
    days_left: number;
    count: number;
};

type Props = {
    nextF29: NextF29 | null;
    year: number;
    month: number;
    years: number[];
    months: MonthRow[];
    totals: Amounts & { count: number; tax_paid: number; tax_pending: number };
    overdue: OverdueRow[];
    payments: PaymentRow[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'IVA y Neto', href: ivaIndex() },
];

const HEAD =
    'py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500';

export default function IvaIndex({
    nextF29,
    year,
    month,
    years,
    months,
    totals,
    overdue,
    payments,
}: Props) {
    const { isFiltering } = useNavigationLoading();
    // Pestañas: resumen por mes o detalle de facturas (al elegir un mes se abre el detalle)
    const [tab, setTab] = useState<'meses' | 'facturas'>(
        month ? 'facturas' : 'meses',
    );
    const selected = month ? months.find((m) => m.month === month) : null;
    const periodLabel = selected ? `${selected.label} ${year}` : `Año ${year}`;
    const periodAmounts: Amounts = selected ?? totals;
    const taxPaid = selected
        ? selected.f29_status === 'paid'
            ? selected.tax
            : 0
        : totals.tax_paid;
    const taxPending = selected
        ? selected.f29_status === 'pending' || selected.f29_status === 'overdue'
            ? selected.tax
            : 0
        : totals.tax_pending;

    // Meses a mostrar: desde el primero con facturas hasta hoy (o diciembre en años pasados)
    const today = new Date();
    const lastMonth = year === today.getFullYear() ? today.getMonth() + 1 : 12;
    const firstMonth = months.find((m) => m.count > 0)?.month ?? 0;
    const visibleMonths = firstMonth
        ? months.filter(
              (m) =>
                  (m.month >= firstMonth && m.month <= lastMonth) ||
                  m.count > 0,
          )
        : [];
    const hiddenBefore =
        firstMonth > 1
            ? `${months[0].label} a ${months[firstMonth - 2].label}`
            : null;
    const ref = (m: MonthRow): PeriodRef => ({
        year,
        month: m.month,
        label: m.label,
        tax: m.tax,
        postponed_months: m.postponed_months,
        f29_paid_at: m.f29_paid_at,
    });

    // Detalle agrupado por mes de factura (solo meses con facturas), en orden cronológico
    const groups = months
        .map((m) => ({
            month: m,
            rows: payments.filter((p) => p.month === m.month),
        }))
        .filter((g) => g.rows.length > 0);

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

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="IVA y Neto"
                        description="Por fecha de factura: cuánto queda para la empresa (neto), cuánto IVA hay que pagar y cuándo vence el F29"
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

                {overdue.length > 0 && <OverdueAlert rows={overdue} />}

                {nextF29 && (
                    <NextF29Banner
                        f29={nextF29}
                        onOpen={() => {
                            setTab('facturas');
                            go({
                                year: nextF29.period_year,
                                month: nextF29.period_month,
                            });
                        }}
                    />
                )}

                {/* Totales del período elegido */}
                {isFiltering ? (
                    <div className="space-y-6">
                        <StatCardsSkeleton count={4} />
                        <TableSkeleton rows={6} columns={6} />
                    </div>
                ) : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <SummaryCard
                                title={`Facturado · ${periodLabel}`}
                                value={periodAmounts.total}
                                hint="Total de las facturas, con IVA"
                                icon={<FileText className="h-4 w-4" />}
                                iconClass="from-slate-600 to-slate-800"
                            />
                            <SummaryCard
                                title={`Neto · ${periodLabel}`}
                                value={periodAmounts.net}
                                hint="Lo que queda para la empresa"
                                icon={<Wallet className="h-4 w-4" />}
                                iconClass="from-emerald-500 to-teal-600"
                                valueClass="text-emerald-600 dark:text-emerald-400"
                            />
                            <SummaryCard
                                title="IVA pendiente"
                                value={taxPending}
                                hint={
                                    selected && selected.f29_status !== 'paid'
                                        ? `F29 vence el ${formatDate(selected.f29_due)}`
                                        : 'F29 por pagar del período'
                                }
                                icon={<Landmark className="h-4 w-4" />}
                                iconClass="from-amber-500 to-orange-600"
                                valueClass="text-amber-600 dark:text-amber-400"
                            />
                            <SummaryCard
                                title="IVA pagado"
                                value={taxPaid}
                                hint={
                                    selected?.f29_paid_at
                                        ? `Pagado el ${formatDate(selected.f29_paid_at)}`
                                        : 'F29 ya pagados del período'
                                }
                                icon={<CheckCircle2 className="h-4 w-4" />}
                                iconClass="from-sky-500 to-blue-600"
                            />
                        </div>

                        <div
                            role="tablist"
                            aria-label="Vista de IVA"
                            className="flex gap-1 border-b border-slate-200 dark:border-slate-800"
                        >
                            <TabButton
                                active={tab === 'meses'}
                                onClick={() => setTab('meses')}
                            >
                                IVA por mes · {year}
                            </TabButton>
                            <TabButton
                                active={tab === 'facturas'}
                                onClick={() => setTab('facturas')}
                            >
                                Detalle de facturas
                                <span className="rounded-full bg-slate-100 px-1.5 text-[11px] font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                                    {payments.length}
                                </span>
                            </TabButton>
                        </div>

                        {/* Pestaña 1: resumen por mes de factura */}
                        {tab === 'meses' && (
                            <section role="tabpanel" className="space-y-3">
                                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs dark:border-slate-800/80">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                                <TableHead className={HEAD}>
                                                    Mes
                                                </TableHead>
                                                <TableHead
                                                    className={cn(
                                                        HEAD,
                                                        'hidden text-right md:table-cell',
                                                    )}
                                                >
                                                    Facturas
                                                </TableHead>
                                                <TableHead
                                                    className={cn(
                                                        HEAD,
                                                        'hidden text-right md:table-cell',
                                                    )}
                                                >
                                                    Facturado
                                                </TableHead>
                                                <TableHead
                                                    className={cn(
                                                        HEAD,
                                                        'hidden text-right sm:table-cell',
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
                                                <TableHead
                                                    className={cn(
                                                        HEAD,
                                                        'text-right',
                                                    )}
                                                >
                                                    F29
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {visibleMonths.length === 0 && (
                                                <TableRow>
                                                    <TableCell
                                                        colSpan={6}
                                                        className="py-10 text-center text-sm text-slate-500"
                                                    >
                                                        No hay facturas
                                                        registradas en {year}.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                            {visibleMonths.map((m) => (
                                                <TableRow
                                                    key={m.month}
                                                    onClick={() => {
                                                        setTab('facturas');
                                                        go({ month: m.month });
                                                    }}
                                                    className={cn(
                                                        'cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50',
                                                        m.month === month &&
                                                            'bg-slate-100/80 dark:bg-slate-800/60',
                                                        m.count === 0 &&
                                                            'text-slate-400',
                                                    )}
                                                >
                                                    <TableCell className="font-medium">
                                                        {m.label}
                                                    </TableCell>
                                                    <TableCell className="hidden text-right md:table-cell">
                                                        {m.count || '—'}
                                                    </TableCell>
                                                    <TableCell className="hidden text-right md:table-cell">
                                                        {m.count
                                                            ? formatCurrency(
                                                                  m.total,
                                                              )
                                                            : '—'}
                                                    </TableCell>
                                                    <TableCell className="hidden text-right font-medium text-emerald-700 sm:table-cell dark:text-emerald-400">
                                                        {m.count
                                                            ? formatCurrency(
                                                                  m.net,
                                                              )
                                                            : '—'}
                                                    </TableCell>
                                                    <TableCell className="text-right font-medium text-amber-700 dark:text-amber-400">
                                                        {m.count
                                                            ? formatCurrency(
                                                                  m.tax,
                                                              )
                                                            : '—'}
                                                    </TableCell>
                                                    <TableCell className="text-right text-xs">
                                                        {m.count ? (
                                                            <div className="flex flex-col items-end gap-1">
                                                                <span className="text-slate-700 dark:text-slate-300">
                                                                    {formatDate(
                                                                        m.f29_due,
                                                                    )}
                                                                </span>
                                                                <div className="flex flex-wrap justify-end gap-1">
                                                                    <PostponedBadge
                                                                        months={
                                                                            m.postponed_months
                                                                        }
                                                                    />
                                                                    <StatusBadge
                                                                        row={m}
                                                                    />
                                                                </div>
                                                                <PeriodDialog
                                                                    period={ref(
                                                                        m,
                                                                    )}
                                                                />
                                                            </div>
                                                        ) : (
                                                            '—'
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                        <TableFooter>
                                            <TableRow className="font-semibold">
                                                <TableCell>
                                                    Total {year}
                                                </TableCell>
                                                <TableCell className="hidden text-right md:table-cell">
                                                    {totals.count}
                                                </TableCell>
                                                <TableCell className="hidden text-right md:table-cell">
                                                    {formatCurrency(
                                                        totals.total,
                                                    )}
                                                </TableCell>
                                                <TableCell className="hidden text-right text-emerald-700 sm:table-cell dark:text-emerald-400">
                                                    {formatCurrency(totals.net)}
                                                </TableCell>
                                                <TableCell className="text-right text-amber-700 dark:text-amber-400">
                                                    {formatCurrency(totals.tax)}
                                                </TableCell>
                                                <TableCell />
                                            </TableRow>
                                        </TableFooter>
                                    </Table>
                                </div>
                                <p className="text-xs text-slate-500">
                                    {hiddenBefore &&
                                        `${hiddenBefore}: sin facturas. `}
                                    Toca un mes para ver el detalle de sus
                                    facturas.
                                </p>
                            </section>
                        )}

                        {/* Pestaña 2: detalle de cada factura, agrupado por mes con su subtotal */}
                        {tab === 'facturas' && (
                            <section role="tabpanel" className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        Facturas · {periodLabel}
                                    </h2>
                                    {month > 0 && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => go({ month: 0 })}
                                        >
                                            Ver todo el año
                                        </Button>
                                    )}
                                </div>

                                {groups.length === 0 ? (
                                    <div className="rounded-2xl border border-slate-200/80 bg-card p-8 text-center text-sm text-slate-500 dark:border-slate-800/80">
                                        No hay facturas registradas en este
                                        período. Regístralas con el botón{' '}
                                        <strong>Factura</strong> de cada pago.
                                    </div>
                                ) : (
                                    <>
                                        {/* Escritorio: una tabla con un bloque por mes */}
                                        <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs lg:block dark:border-slate-800/80">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                                        <TableHead
                                                            className={HEAD}
                                                        >
                                                            Factura
                                                        </TableHead>
                                                        <TableHead
                                                            className={HEAD}
                                                        >
                                                            Cliente
                                                        </TableHead>
                                                        <TableHead
                                                            className={HEAD}
                                                        >
                                                            Concepto
                                                        </TableHead>
                                                        <TableHead
                                                            className={cn(
                                                                HEAD,
                                                                'text-right',
                                                            )}
                                                        >
                                                            Total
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
                                                {groups.map(
                                                    ({ month: m, rows }) => (
                                                        <TableBody
                                                            key={m.month}
                                                        >
                                                            <TableRow className="bg-slate-50/60 hover:bg-slate-50/60 dark:bg-slate-900/40">
                                                                <TableCell
                                                                    colSpan={6}
                                                                    className="py-2 text-xs font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-300"
                                                                >
                                                                    {m.label}{' '}
                                                                    {year} ·{' '}
                                                                    {m.count}{' '}
                                                                    {m.count ===
                                                                    1
                                                                        ? 'factura'
                                                                        : 'facturas'}{' '}
                                                                    · F29 vence
                                                                    el{' '}
                                                                    {formatDate(
                                                                        m.f29_due,
                                                                    )}
                                                                    {m.postponed_months >
                                                                        0 &&
                                                                        ` (postergado ${m.postponed_months} ${m.postponed_months === 1 ? 'mes' : 'meses'})`}
                                                                    {m.f29_paid_at &&
                                                                        ` · pagado el ${formatDate(m.f29_paid_at)}`}
                                                                </TableCell>
                                                            </TableRow>
                                                            {rows.map((p) => (
                                                                <TableRow
                                                                    key={p.id}
                                                                >
                                                                    <TableCell className="text-xs">
                                                                        <span className="font-medium text-slate-800 dark:text-slate-200">
                                                                            N°{' '}
                                                                            {p.invoice_number ||
                                                                                's/n'}
                                                                        </span>
                                                                        <span className="block text-slate-500">
                                                                            {formatDate(
                                                                                p.invoice_date,
                                                                            )}
                                                                        </span>
                                                                        {p.contract_id && (
                                                                            <div className="mt-1">
                                                                                <InvoiceButton
                                                                                    contractId={
                                                                                        p.contract_id
                                                                                    }
                                                                                    payment={
                                                                                        p
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell className="min-w-36 font-medium whitespace-normal">
                                                                        {p.client ??
                                                                            'Sin cliente'}
                                                                        <ContractLink
                                                                            payment={
                                                                                p
                                                                            }
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell className="min-w-40 whitespace-normal text-slate-600 dark:text-slate-300">
                                                                        {
                                                                            p.label
                                                                        }
                                                                        <CollectionStatus
                                                                            payment={
                                                                                p
                                                                            }
                                                                        />
                                                                    </TableCell>
                                                                    <TableCell className="text-right">
                                                                        {formatCurrency(
                                                                            p.total,
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell className="text-right font-medium text-emerald-700 dark:text-emerald-400">
                                                                        {formatCurrency(
                                                                            p.net,
                                                                        )}
                                                                    </TableCell>
                                                                    <TableCell className="text-right font-medium text-amber-700 dark:text-amber-400">
                                                                        {formatCurrency(
                                                                            p.tax,
                                                                        )}
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                            <TableRow className="border-b-2 border-slate-200 font-semibold hover:bg-transparent dark:border-slate-700">
                                                                <TableCell
                                                                    colSpan={3}
                                                                    className="text-right text-xs text-slate-500 uppercase"
                                                                >
                                                                    Subtotal{' '}
                                                                    {m.label}
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    {formatCurrency(
                                                                        m.total,
                                                                    )}
                                                                </TableCell>
                                                                <TableCell className="text-right text-emerald-700 dark:text-emerald-400">
                                                                    {formatCurrency(
                                                                        m.net,
                                                                    )}
                                                                </TableCell>
                                                                <TableCell className="text-right text-amber-700 dark:text-amber-400">
                                                                    {formatCurrency(
                                                                        m.tax,
                                                                    )}
                                                                </TableCell>
                                                            </TableRow>
                                                        </TableBody>
                                                    ),
                                                )}
                                                {groups.length > 1 && (
                                                    <TableFooter>
                                                        <TableRow className="font-semibold">
                                                            <TableCell
                                                                colSpan={3}
                                                                className="text-right text-xs uppercase"
                                                            >
                                                                Total {year}
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                {formatCurrency(
                                                                    totals.total,
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right text-emerald-700 dark:text-emerald-400">
                                                                {formatCurrency(
                                                                    totals.net,
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-right text-amber-700 dark:text-amber-400">
                                                                {formatCurrency(
                                                                    totals.tax,
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    </TableFooter>
                                                )}
                                            </Table>
                                        </div>

                                        {/* Celular y tablet: un bloque por mes con tarjetas */}
                                        <div className="space-y-5 lg:hidden">
                                            {groups.map(
                                                ({ month: m, rows }) => (
                                                    <div
                                                        key={m.month}
                                                        className="space-y-3"
                                                    >
                                                        <div className="border-b border-slate-200 pb-1 dark:border-slate-700">
                                                            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                                    {m.label}{' '}
                                                                    {year}
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    Neto{' '}
                                                                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                                                        {formatCurrency(
                                                                            m.net,
                                                                        )}
                                                                    </span>
                                                                    {' · '}IVA{' '}
                                                                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                                                                        {formatCurrency(
                                                                            m.tax,
                                                                        )}
                                                                    </span>
                                                                </p>
                                                            </div>
                                                            <p className="text-xs text-slate-500">
                                                                F29 vence el{' '}
                                                                {formatDate(
                                                                    m.f29_due,
                                                                )}
                                                                {m.postponed_months >
                                                                    0 &&
                                                                    ` (postergado ${m.postponed_months} ${m.postponed_months === 1 ? 'mes' : 'meses'})`}
                                                                {m.f29_paid_at &&
                                                                    ` · pagado el ${formatDate(m.f29_paid_at)}`}
                                                            </p>
                                                        </div>
                                                        <div className="grid gap-3 md:grid-cols-2">
                                                            {rows.map((p) => (
                                                                <PaymentCard
                                                                    key={p.id}
                                                                    payment={p}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    </>
                                )}
                            </section>
                        )}

                        <div className="flex gap-3 rounded-2xl border border-blue-200/70 bg-blue-50/60 p-4 text-sm text-slate-600 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-300">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                            <p>
                                El IVA se agrupa por la{' '}
                                <strong>fecha de factura</strong> de cada pago y
                                se declara en el F29 del mes siguiente (con
                                factura electrónica vence el día 20). El neto y
                                el IVA se separan según la cotización de cada
                                contrato. Es una referencia: al IVA de las
                                ventas se le descuenta el IVA de las compras
                                (crédito fiscal), que este sistema no registra.
                            </p>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}

IvaIndex.layout = { breadcrumbs };

/** Lo próximo que hay que pagar: IVA del mes de facturas que vence el próximo día 20. */
function NextF29Banner({ f29, onOpen }: { f29: NextF29; onOpen: () => void }) {
    const when =
        f29.days_left === 0
            ? 'vence hoy'
            : f29.days_left === 1
              ? 'vence mañana'
              : `faltan ${f29.days_left} días`;
    // Ej.: "IVA de Octubre 2026 (postergado 2 meses) $174.800 + Diciembre 2026 $11.400"
    const periodsText =
        f29.count === 0
            ? `facturas de ${f29.periods.map((p) => p.label).join(' y ')}: no hay facturas registradas`
            : 'IVA de ' +
              f29.periods
                  .filter((p) => p.count > 0)
                  .map(
                      (p) =>
                          `${p.label}${p.postponed_months ? ` (postergado ${p.postponed_months} ${p.postponed_months === 1 ? 'mes' : 'meses'})` : ''} ${formatCurrency(p.tax)}`,
                  )
                  .join(' + ');

    return (
        <section className="flex flex-col gap-4 rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 to-orange-50 p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:from-amber-950/30 dark:to-orange-950/20">
            <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
                    <CalendarClock className="h-5 w-5" />
                </div>
                <div>
                    <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase dark:text-amber-300">
                        Próximo pago de IVA (F29)
                    </p>
                    <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                        {formatCurrency(f29.tax)}
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">
                        Hasta el <strong>{formatDate(f29.due_date)}</strong> (
                        {when}) · {periodsText}
                    </p>
                </div>
            </div>
            {f29.count > 0 && (
                <button
                    type="button"
                    onClick={onOpen}
                    className="self-start rounded-lg border border-amber-300 bg-white/70 px-3 py-1.5 text-sm font-medium text-amber-800 hover:bg-white sm:self-center dark:border-amber-800 dark:bg-transparent dark:text-amber-300"
                >
                    Ver facturas
                </button>
            )}
        </section>
    );
}

function PostponedBadge({ months }: { months: number }) {
    if (!months) {
        return null;
    }

    return (
        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
            Postergado {months} {months === 1 ? 'mes' : 'meses'}
        </span>
    );
}

function TabButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onClick}
            className={cn(
                '-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                active
                    ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-slate-100'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
            )}
        >
            {children}
        </button>
    );
}

/** Estado del F29 de un mes con facturas: pagado, vencido o por vencer. */
function StatusBadge({ row }: { row: MonthRow }) {
    if (row.f29_status === 'paid') {
        return (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                Pagado {row.f29_paid_at && formatDate(row.f29_paid_at)}
            </span>
        );
    }

    if (row.f29_status === 'overdue') {
        return (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                Vencido
            </span>
        );
    }

    return (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            {row.days_left === 0 ? 'Vence hoy' : `Faltan ${row.days_left} días`}
        </span>
    );
}

/** F29 que ya vencieron sin pago registrado: o se pagaron y falta marcarlos, o están atrasados. */
function OverdueAlert({ rows }: { rows: OverdueRow[] }) {
    return (
        <section className="flex gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 dark:border-red-900/60 dark:bg-red-950/20">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                    {rows.length === 1
                        ? 'Hay un F29 vencido sin pago registrado'
                        : `Hay ${rows.length} F29 vencidos sin pago registrado`}
                </p>
                <ul className="space-y-1.5">
                    {rows.map((r) => (
                        <li
                            key={`${r.year}-${r.month}`}
                            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700 dark:text-slate-300"
                        >
                            <span>
                                IVA de <strong>{r.label}</strong>{' '}
                                {formatCurrency(r.tax)} · vencía el{' '}
                                {formatDate(r.due_date)}
                            </span>
                            <PeriodDialog
                                period={{ ...r, f29_paid_at: null }}
                                markPaid
                                trigger={
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 bg-white text-xs dark:bg-transparent"
                                    >
                                        Registrar pago
                                    </Button>
                                }
                            />
                        </li>
                    ))}
                </ul>
                <p className="text-xs text-slate-500">
                    Si ya lo pagaste, registra la fecha de pago para que deje de
                    aparecer aquí.
                </p>
            </div>
        </section>
    );
}

/** Ajusta un mes de IVA: postergación del F29 (0 a 2 meses, como permite el SII) y fecha de pago. */
function PeriodDialog({
    period,
    trigger,
    markPaid = false,
}: {
    period: PeriodRef;
    trigger?: React.ReactNode;
    /** Abre con "F29 pagado" ya marcado (botón "Registrar pago"). */
    markPaid?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [months, setMonths] = useState(String(period.postponed_months));
    const [paid, setPaid] = useState(period.f29_paid_at !== null);
    const [paidAt, setPaidAt] = useState(period.f29_paid_at ?? '');
    const [processing, setProcessing] = useState(false);

    // Vencimiento del F29 con la postergación elegida: día 20, (1 + meses) después del mes de factura
    const dueFor = (n: number) => {
        const d = new Date(period.year, period.month - 1 + 1 + n, 20);

        return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    };

    function reset() {
        setMonths(String(period.postponed_months));
        setPaid(markPaid || period.f29_paid_at !== null);
        setPaidAt(period.f29_paid_at ?? new Date().toLocaleDateString('en-CA'));
    }

    function save() {
        setProcessing(true);
        router.put(
            updatePeriod([period.year, period.month]).url,
            {
                postponed_months: Number(months),
                paid_at: paid && paidAt ? paidAt : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => setOpen(false),
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);

                if (value) {
                    reset();
                }
            }}
        >
            <DialogTrigger asChild onClick={(e) => e.stopPropagation()}>
                {trigger ?? (
                    <button
                        type="button"
                        className="text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline dark:hover:text-slate-200"
                    >
                        {period.f29_paid_at ? 'Editar' : 'Postergar o pagar'}
                    </button>
                )}
            </DialogTrigger>
            <DialogContent onClick={(e) => e.stopPropagation()}>
                <DialogTitle>
                    F29 de {period.label}
                    {period.label.includes(String(period.year))
                        ? ''
                        : ` ${period.year}`}
                </DialogTitle>
                <DialogDescription>
                    IVA del mes: {formatCurrency(period.tax)}. Sin postergar
                    vence el {dueFor(0)}.
                </DialogDescription>

                <div className="space-y-4">
                    <div className="grid gap-2">
                        <Label>Postergación</Label>
                        <Select value={months} onValueChange={setMonths}>
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="0">
                                    Sin postergar · vence el {dueFor(0)}
                                </SelectItem>
                                <SelectItem value="1">
                                    Postergado 1 mes · vence el {dueFor(1)}
                                </SelectItem>
                                <SelectItem value="2">
                                    Postergado 2 meses · vence el {dueFor(2)}
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id={`paid-${period.year}-${period.month}`}
                                checked={paid}
                                onCheckedChange={(v) => setPaid(v === true)}
                            />
                            <Label
                                htmlFor={`paid-${period.year}-${period.month}`}
                            >
                                F29 pagado
                            </Label>
                        </div>
                        {paid && (
                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor={`paid-at-${period.year}-${period.month}`}
                                    className="text-xs text-slate-500"
                                >
                                    Fecha de pago
                                </Label>
                                <Input
                                    id={`paid-at-${period.year}-${period.month}`}
                                    type="date"
                                    value={paidAt}
                                    onChange={(e) => setPaidAt(e.target.value)}
                                />
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        onClick={save}
                        disabled={processing || (paid && !paidAt)}
                    >
                        Guardar
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function PaymentCard({ payment: p }: { payment: PaymentRow }) {
    return (
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {p.client ?? 'Sin cliente'}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                        {p.label}
                    </p>
                    <p className="text-xs text-slate-500">
                        Factura N° {p.invoice_number || 's/n'} ·{' '}
                        {formatDate(p.invoice_date)}
                        <ContractLink payment={p} inline />
                    </p>
                    <CollectionStatus payment={p} />
                </div>
                <p className="shrink-0 font-semibold">
                    {formatCurrency(p.total)}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800/60">
                <div>
                    <p className="text-xs text-slate-500">Neto</p>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(p.net)}
                    </p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-slate-500">IVA</p>
                    <p className="font-semibold text-amber-700 dark:text-amber-400">
                        {formatCurrency(p.tax)}
                    </p>
                </div>
            </div>
            {p.contract_id && (
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800/60">
                    <InvoiceButton contractId={p.contract_id} payment={p} />
                </div>
            )}
        </div>
    );
}

/** Si la factura ya se cobró o todavía está por cobrar. */
function CollectionStatus({ payment }: { payment: PaymentRow }) {
    return payment.status === 'paid' ? (
        <span className="mt-0.5 block text-xs text-emerald-700 dark:text-emerald-400">
            Cobrada el {formatDate(payment.paid_at)}
        </span>
    ) : (
        <span className="mt-0.5 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
            <CalendarClock className="h-3 w-3" /> Por cobrar (el IVA se paga
            igual)
        </span>
    );
}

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
        <Card className="relative gap-0 overflow-hidden border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {title}
                </span>
                <div
                    className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-xs',
                        iconClass,
                    )}
                >
                    {icon}
                </div>
            </div>
            <p
                className={cn(
                    'mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100',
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
