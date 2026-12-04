import { Head, Link, router } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    DollarSign,
    Pencil,
    Receipt,
    RotateCcw,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    destroy as destroyPayment,
    markPending,
} from '@/actions/App/Http/Controllers/ContractPaymentController';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { GlobalPaymentDialog } from '@/components/global-payment-dialog';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import {
    InvoiceButton,
    MarkPaidDialog,
    PaymentFormDialog,
} from '@/components/payment-plan-dialogs';
import { PaymentStatusBadge } from '@/components/payment-status-badge';
import { SearchInput } from '@/components/search-input';
import { TableSkeleton } from '@/components/skeletons';
import { Button } from '@/components/ui/button';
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
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { formatCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/date';
import { show as showContract } from '@/routes/contratos';
import { show as showQuotation } from '@/routes/cotizaciones';
import { index as pagosIndex } from '@/routes/pagos';
import type { BreadcrumbItem } from '@/types';
import type { ContractPayment } from '@/types/models';
import type { Paginated } from '@/types/pagination';

type ContractWithClient = {
    id: number;
    contract_number: string;
    client?: { id: number; name: string };
    quotation?: { id: number; folio: string };
};

type PaymentExtended = ContractPayment & {
    contract: ContractWithClient;
};

type ContractOption = {
    id: number;
    contract_number: string;
    client_name: string;
    quotation_folio: string;
    total_amount: string;
    pending_total: number;
};

type Props = {
    payments: Paginated<PaymentExtended>;
    stats: {
        totalPaid: number;
        totalPending: number;
        totalOverdue: number;
        paidThisMonth: number;
    };
    filters: {
        search?: string;
        status?: string;
        payment_method?: string;
    };
    contracts: ContractOption[];
    paymentMethods: { value: string; label: string }[];
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Pagos', href: pagosIndex() }];

const PAYMENT_METHOD_LABELS: Record<string, string> = {
    transferencia: 'Transferencia',
    efectivo: 'Efectivo',
    tarjeta: 'Tarjeta',
    cheque: 'Cheque',
    otro: 'Otro',
};

export default function PagosIndex({
    payments,
    stats,
    filters,
    contracts,
    paymentMethods,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const { isFiltering } = useNavigationLoading();
    const hasActiveFilters = Boolean(
        filters.search || filters.status || filters.payment_method,
    );

    function applyFilters(
        next: Partial<{
            search: string;
            status: string;
            payment_method: string;
        }>,
    ) {
        router.get(
            pagosIndex().url,
            {
                search,
                status: filters.status,
                payment_method: filters.payment_method,
                ...next,
            },
            { preserveState: true, replace: true },
        );
    }

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        applyFilters({ search });
    }

    function clearFilters() {
        setSearch('');
        router.get(
            pagosIndex().url,
            {},
            { preserveState: true, replace: true },
        );
    }

    return (
        <>
            <Head title="Control de Pagos" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="Control de Pagos y Cobranzas"
                        description="Administra y haz seguimiento a todos los pagos ingresados y pendientes"
                    />
                    <GlobalPaymentDialog contracts={contracts} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="relative overflow-hidden border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Total Recibido
                            </span>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
                                <CheckCircle2 className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                                {formatCurrency(stats.totalPaid)}
                            </p>
                        </div>
                    </Card>

                    <Card className="relative overflow-hidden border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Cobrado Este Mes
                            </span>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xs">
                                <Calendar className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                                {formatCurrency(stats.paidThisMonth)}
                            </p>
                        </div>
                    </Card>

                    <Card className="relative overflow-hidden border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Saldo Pendiente por Cobrar
                            </span>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xs">
                                <Clock className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
                                {formatCurrency(stats.totalPending)}
                            </p>
                        </div>
                    </Card>

                    <Card className="relative overflow-hidden border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Pagos Vencidos
                            </span>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-xs">
                                <Receipt className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <p className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                                {formatCurrency(stats.totalOverdue)}
                            </p>
                        </div>
                    </Card>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/70 bg-card/60 p-3 shadow-2xs">
                    <form
                        onSubmit={submitSearch}
                        className="flex min-w-[240px] flex-1 gap-2 sm:max-w-sm"
                    >
                        <SearchInput
                            value={search}
                            onChange={setSearch}
                            onClear={() => {
                                setSearch('');
                                applyFilters({ search: '' });
                            }}
                            placeholder="Buscar cliente, folio, contrato..."
                        />
                        <Button type="submit" variant="secondary">
                            Buscar
                        </Button>
                    </form>

                    <Select
                        value={filters.status ?? 'all'}
                        onValueChange={(value) =>
                            applyFilters({
                                status: value === 'all' ? '' : value,
                            })
                        }
                    >
                        <SelectTrigger className="h-9.5 w-44 bg-card">
                            <SelectValue placeholder="Todos los estados" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                Todos los estados
                            </SelectItem>
                            <SelectItem value="paid">Pagados</SelectItem>
                            <SelectItem value="pending">Pendientes</SelectItem>
                            <SelectItem value="overdue">Vencidos</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={filters.payment_method ?? 'all'}
                        onValueChange={(value) =>
                            applyFilters({
                                payment_method: value === 'all' ? '' : value,
                            })
                        }
                    >
                        <SelectTrigger className="h-9.5 w-44 bg-card">
                            <SelectValue placeholder="Todos los métodos" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                Todos los métodos
                            </SelectItem>
                            {paymentMethods.map((m) => (
                                <SelectItem key={m.value} value={m.value}>
                                    {m.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {hasActiveFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={clearFilters}
                            className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                            <RotateCcw className="h-3.5 w-3.5" /> Limpiar
                        </Button>
                    )}
                </div>

                {isFiltering ? (
                    <TableSkeleton rows={6} columns={8} />
                ) : (
                    <>
                        <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs xl:block">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                        <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Cliente
                                        </TableHead>
                                        <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Origen
                                        </TableHead>
                                        <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Concepto
                                        </TableHead>
                                        <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Vencimiento / Pago
                                        </TableHead>
                                        <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Método
                                        </TableHead>
                                        <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Estado
                                        </TableHead>
                                        <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Monto
                                        </TableHead>
                                        <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                            Acciones
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payments.data.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={8}
                                                className="py-12 text-center text-slate-500"
                                            >
                                                No hay pagos registrados que
                                                coincidan con la búsqueda.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {payments.data.map((payment) => {
                                        const amountDisplay =
                                            payment.status === 'paid'
                                                ? (payment.paid_amount ??
                                                  payment.amount)
                                                : payment.amount;

                                        return (
                                            <TableRow
                                                key={payment.id}
                                                className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                                            >
                                                <TableCell className="min-w-36 font-semibold whitespace-normal text-slate-900 dark:text-slate-100">
                                                    {payment.contract?.client
                                                        ?.name ?? 'Sin cliente'}
                                                </TableCell>

                                                <TableCell className="text-xs">
                                                    <div className="space-y-0.5">
                                                        {payment.contract
                                                            ?.contract_number && (
                                                            <Link
                                                                href={showContract(
                                                                    payment
                                                                        .contract
                                                                        .id,
                                                                )}
                                                                className="block font-medium text-slate-700 hover:underline dark:text-slate-300"
                                                            >
                                                                {
                                                                    payment
                                                                        .contract
                                                                        .contract_number
                                                                }
                                                            </Link>
                                                        )}
                                                        {payment.contract
                                                            ?.quotation
                                                            ?.folio && (
                                                            <Link
                                                                href={showQuotation(
                                                                    payment
                                                                        .contract
                                                                        .quotation
                                                                        .id,
                                                                )}
                                                                className="block text-[11px] text-slate-400 hover:underline"
                                                            >
                                                                Cotiz.{' '}
                                                                {
                                                                    payment
                                                                        .contract
                                                                        .quotation
                                                                        .folio
                                                                }
                                                            </Link>
                                                        )}
                                                    </div>
                                                </TableCell>

                                                <TableCell className="min-w-40 font-medium whitespace-normal text-slate-700 dark:text-slate-300">
                                                    {payment.label}
                                                    {payment.notes && (
                                                        <p className="max-w-xs truncate text-[11px] text-slate-400">
                                                            {payment.notes}
                                                        </p>
                                                    )}
                                                </TableCell>

                                                <TableCell className="min-w-24 text-xs font-medium whitespace-normal text-slate-500">
                                                    {payment.status ===
                                                    'paid' ? (
                                                        <span>
                                                            Pagado el{' '}
                                                            {formatDate(
                                                                payment.paid_at,
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span>
                                                            Vence el{' '}
                                                            {formatDate(
                                                                payment.due_date,
                                                            )}
                                                        </span>
                                                    )}
                                                </TableCell>

                                                <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                                                    {payment.payment_method
                                                        ? (PAYMENT_METHOD_LABELS[
                                                              payment
                                                                  .payment_method
                                                          ] ??
                                                          payment.payment_method)
                                                        : '-'}
                                                </TableCell>

                                                <TableCell>
                                                    <PaymentStatusBadge
                                                        status={payment.status}
                                                        overdue={
                                                            payment.is_overdue
                                                        }
                                                    />
                                                </TableCell>

                                                <TableCell className="text-right font-semibold text-slate-900 dark:text-slate-100">
                                                    {formatCurrency(
                                                        amountDisplay,
                                                    )}
                                                </TableCell>

                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-1.5">
                                                        <PaymentActions
                                                            payment={payment}
                                                        />
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Celular y tablet: una tarjeta por pago en vez de la tabla */}
                        <div className="grid gap-3 md:grid-cols-2 xl:hidden">
                            {payments.data.length === 0 && (
                                <div className="rounded-2xl border border-slate-200/80 bg-card p-8 text-center text-sm text-slate-500 md:col-span-2 dark:border-slate-800/80">
                                    No hay pagos registrados que coincidan con
                                    la búsqueda.
                                </div>
                            )}
                            {payments.data.map((payment) => {
                                const amountDisplay =
                                    payment.status === 'paid'
                                        ? (payment.paid_amount ??
                                          payment.amount)
                                        : payment.amount;

                                return (
                                    <div
                                        key={payment.id}
                                        className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {payment.contract?.client
                                                        ?.name ?? 'Sin cliente'}
                                                </p>
                                                <p className="text-sm text-slate-600 dark:text-slate-300">
                                                    {payment.label}
                                                </p>
                                                {payment.notes && (
                                                    <p className="truncate text-[11px] text-slate-400">
                                                        {payment.notes}
                                                    </p>
                                                )}
                                            </div>
                                            <p className="shrink-0 font-semibold text-slate-900 dark:text-slate-100">
                                                {formatCurrency(amountDisplay)}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
                                            <PaymentStatusBadge
                                                status={payment.status}
                                                overdue={payment.is_overdue}
                                            />
                                            <span>
                                                {payment.status === 'paid'
                                                    ? `Pagado el ${formatDate(payment.paid_at)}`
                                                    : `Vence el ${formatDate(payment.due_date)}`}
                                            </span>
                                            {payment.payment_method && (
                                                <span>
                                                    {PAYMENT_METHOD_LABELS[
                                                        payment.payment_method
                                                    ] ?? payment.payment_method}
                                                </span>
                                            )}
                                        </div>

                                        {(payment.contract?.contract_number ||
                                            payment.contract?.quotation
                                                ?.folio) && (
                                            <div className="flex flex-wrap gap-x-3 text-xs">
                                                {payment.contract
                                                    ?.contract_number && (
                                                    <Link
                                                        href={showContract(
                                                            payment.contract.id,
                                                        )}
                                                        className="font-medium text-slate-700 hover:underline dark:text-slate-300"
                                                    >
                                                        {
                                                            payment.contract
                                                                .contract_number
                                                        }
                                                    </Link>
                                                )}
                                                {payment.contract?.quotation
                                                    ?.folio && (
                                                    <Link
                                                        href={showQuotation(
                                                            payment.contract
                                                                .quotation.id,
                                                        )}
                                                        className="text-slate-400 hover:underline"
                                                    >
                                                        Cotiz.{' '}
                                                        {
                                                            payment.contract
                                                                .quotation.folio
                                                        }
                                                    </Link>
                                                )}
                                            </div>
                                        )}

                                        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800/60">
                                            <PaymentActions payment={payment} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}

                <Pagination paginated={payments} />
            </div>
        </>
    );
}

PagosIndex.layout = { breadcrumbs };

/** Botones de cada pago: se usan en la tabla (escritorio) y en la tarjeta (celular). */
function PaymentActions({ payment }: { payment: PaymentExtended }) {
    return (
        <>
            <InvoiceButton contractId={payment.contract_id} payment={payment} />
            <StatusActions payment={payment} />
        </>
    );
}

function StatusActions({ payment }: { payment: PaymentExtended }) {
    if (payment.status !== 'pending') {
        return (
            <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-1 text-xs text-slate-500"
                title="Marcar como pendiente"
                onClick={() =>
                    router.post(
                        markPending([payment.contract_id, payment.id]).url,
                        {},
                        { preserveScroll: true },
                    )
                }
            >
                <RotateCcw className="h-3.5 w-3.5" /> Deshacer pago
            </Button>
        );
    }

    return (
        <>
            <MarkPaidDialog
                contractId={payment.contract_id}
                payment={payment}
                trigger={
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1 text-xs"
                    >
                        <DollarSign className="h-3.5 w-3.5 text-emerald-600" />{' '}
                        Marcar pagado
                    </Button>
                }
            />
            <PaymentFormDialog
                contractId={payment.contract_id}
                payment={payment}
                trigger={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Editar pago"
                    >
                        <Pencil className="h-3.5 w-3.5" />
                    </Button>
                }
            />
            <ConfirmDeleteDialog
                trigger={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-rose-500 hover:text-rose-600"
                        title="Eliminar pago"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                }
                title={`Eliminar "${payment.label}"`}
                description="Esta acción no se puede deshacer."
                url={destroyPayment([payment.contract_id, payment.id]).url}
            />
        </>
    );
}
