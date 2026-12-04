import { Head, Link, router } from '@inertiajs/react';
import {
    Download,
    Eye,
    FileText,
    Plus,
    RotateCcw,
    Send,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { EmptyState } from '@/components/empty-state';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import { QuotationStatusBadge } from '@/components/quotation-status-badge';
import { SearchInput } from '@/components/search-input';
import { TableSkeleton } from '@/components/skeletons';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { formatCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/date';
import { create, destroy, index, pdf, send, show } from '@/routes/cotizaciones';
import type { BreadcrumbItem } from '@/types';
import type { Quotation } from '@/types/models';
import type { Paginated } from '@/types/pagination';

type QuotationRow = Quotation & { contract_exists: boolean };

type Props = {
    quotations: Paginated<QuotationRow>;
    filters: { search?: string; status?: string };
    statuses: { value: string; label: string }[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Cotizaciones', href: index() },
];

const HEAD_CLASS =
    'py-3.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';

export default function QuotationsIndex({
    quotations,
    filters,
    statuses,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [sendingId, setSendingId] = useState<number | null>(null);
    const { isFiltering } = useNavigationLoading();

    const hasActiveFilters = Boolean(filters.search || filters.status);

    function applyFilters(next: Partial<{ search: string; status: string }>) {
        router.get(
            index().url,
            { search, status: filters.status, ...next },
            { preserveState: true, replace: true },
        );
    }

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        applyFilters({ search });
    }

    function clearFilters() {
        setSearch('');
        router.get(index().url, {}, { preserveState: true, replace: true });
    }

    function sendQuotation(id: number) {
        setSendingId(id);
        router.post(
            send(id).url,
            {},
            { preserveScroll: true, onFinish: () => setSendingId(null) },
        );
    }

    /** Botones de cada cotización: compactos con tooltip en escritorio y legibles en tarjeta móvil. */
    function renderActions(quotation: QuotationRow, compact = false) {
        return (
            <>
                {(quotation.status === 'draft' ||
                    quotation.status === 'sent') && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size={compact ? 'icon' : 'sm'}
                                className={
                                    compact
                                        ? 'h-8 w-8 rounded-lg shadow-2xs'
                                        : 'h-8 gap-1.5 rounded-lg px-2.5 text-xs shadow-2xs'
                                }
                                disabled={sendingId === quotation.id}
                                onClick={() => sendQuotation(quotation.id)}
                                aria-label={
                                    quotation.status === 'sent'
                                        ? 'Reenviar cotización'
                                        : 'Enviar cotización'
                                }
                            >
                                {sendingId === quotation.id ? (
                                    <Spinner className="h-3.5 w-3.5" />
                                ) : (
                                    <Send className="h-3.5 w-3.5" />
                                )}
                                {!compact &&
                                    (quotation.status === 'sent'
                                        ? 'Reenviar'
                                        : 'Enviar')}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            {quotation.status === 'sent'
                                ? 'Reenviar por correo'
                                : 'Enviar por correo'}
                        </TooltipContent>
                    </Tooltip>
                )}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="secondary"
                            size={compact ? 'icon' : 'sm'}
                            asChild
                            className={
                                compact
                                    ? 'h-8 w-8 rounded-lg shadow-2xs'
                                    : 'h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium shadow-2xs'
                            }
                            aria-label="Ver detalle"
                        >
                            <Link href={show(quotation.id)}>
                                <Eye className="h-3.5 w-3.5" />
                                {!compact && 'Ver Detalle'}
                            </Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Ver detalle</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="outline"
                            size="icon"
                            asChild
                            className="h-8 w-8 rounded-lg shadow-2xs"
                            aria-label="Descargar PDF"
                        >
                            <a
                                href={pdf(quotation.id).url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <Download className="h-3.5 w-3.5" />
                            </a>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Descargar PDF</TooltipContent>
                </Tooltip>
                {!quotation.contract_exists && (
                    <ConfirmDeleteDialog
                        trigger={
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                title="Eliminar cotización"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        }
                        title={`Eliminar ${quotation.folio}`}
                        description="Se borrará la cotización con sus etapas. Esta acción no se puede deshacer."
                        url={destroy(quotation.id).url}
                    />
                )}
            </>
        );
    }

    return (
        <>
            <Head title="Cotizaciones" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="Cotizaciones"
                        description="Crea, administra y da seguimiento a tus propuestas comerciales"
                    />
                    <Button asChild className="gap-2 shadow-xs">
                        <Link href={create()}>
                            <Plus className="h-4 w-4" /> Nueva cotización
                        </Link>
                    </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/60 p-3 shadow-2xs">
                    <form
                        onSubmit={submitSearch}
                        className="flex min-w-[240px] flex-1 gap-2 sm:max-w-md"
                    >
                        <SearchInput
                            value={search}
                            onChange={setSearch}
                            onClear={() => {
                                setSearch('');
                                applyFilters({ search: '' });
                            }}
                            placeholder="Buscar por folio o cliente..."
                        />
                        <Button type="submit" variant="secondary">
                            Buscar
                        </Button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            value={filters.status ?? 'all'}
                            onValueChange={(value) =>
                                applyFilters({
                                    status: value === 'all' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="h-9.5 w-48 bg-card">
                                <SelectValue placeholder="Todos los estados" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    Todos los estados
                                </SelectItem>
                                {statuses.map((status) => (
                                    <SelectItem
                                        key={status.value}
                                        value={status.value}
                                    >
                                        {status.label}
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
                </div>

                {isFiltering ? (
                    <TableSkeleton rows={6} columns={8} />
                ) : (
                    <>
                        <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs xl:block">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-b border-border/60 bg-muted/40 hover:bg-muted/40">
                                        <TableHead className={HEAD_CLASS}>
                                            Folio
                                        </TableHead>
                                        <TableHead className={HEAD_CLASS}>
                                            Cotización / Cliente
                                        </TableHead>
                                        <TableHead className={HEAD_CLASS}>
                                            Fecha
                                        </TableHead>
                                        <TableHead className={HEAD_CLASS}>
                                            Estado
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            Neto
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            IVA
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            Total
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            Acciones
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {quotations.data.length === 0 && (
                                        <TableRow className="hover:bg-transparent">
                                            <TableCell colSpan={8}>
                                                <EmptyState
                                                    icon={FileText}
                                                    title="No se encontraron cotizaciones"
                                                    description={
                                                        hasActiveFilters
                                                            ? 'Prueba cambiando los filtros o el término de búsqueda.'
                                                            : 'Crea tu primera propuesta comercial para comenzar.'
                                                    }
                                                    action={
                                                        hasActiveFilters ? (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={
                                                                    clearFilters
                                                                }
                                                            >
                                                                Limpiar filtros
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                asChild
                                                                size="sm"
                                                            >
                                                                <Link
                                                                    href={create()}
                                                                >
                                                                    <Plus className="h-4 w-4" />{' '}
                                                                    Nueva
                                                                    cotización
                                                                </Link>
                                                            </Button>
                                                        )
                                                    }
                                                />
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {quotations.data.map((quotation) => (
                                        <TableRow
                                            key={quotation.id}
                                            className="transition-colors hover:bg-muted/35"
                                        >
                                            <TableCell className="font-mono text-xs font-semibold tabular-nums">
                                                <Link
                                                    href={show(quotation.id)}
                                                    className="rounded-md bg-muted/70 px-2 py-1 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                                                >
                                                    {quotation.folio}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="min-w-44 whitespace-normal">
                                                {quotation.title ? (
                                                    <>
                                                        <Link
                                                            href={show(
                                                                quotation.id,
                                                            )}
                                                            className="font-semibold text-foreground hover:underline"
                                                        >
                                                            {quotation.title}
                                                        </Link>
                                                        <p className="text-xs text-muted-foreground">
                                                            {
                                                                quotation.client
                                                                    .name
                                                            }
                                                        </p>
                                                    </>
                                                ) : (
                                                    <Link
                                                        href={show(
                                                            quotation.id,
                                                        )}
                                                        className="font-medium text-foreground/90 hover:underline"
                                                    >
                                                        {quotation.client.name}
                                                    </Link>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs font-medium text-muted-foreground tabular-nums">
                                                {formatDate(
                                                    quotation.issue_date,
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <QuotationStatusBadge
                                                    status={quotation.status}
                                                />
                                            </TableCell>
                                            <TableCell className="text-right font-medium text-foreground/80 tabular-nums">
                                                {formatCurrency(
                                                    quotation.subtotal,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right text-xs font-medium text-muted-foreground tabular-nums">
                                                {formatCurrency(
                                                    quotation.tax_amount,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-foreground tabular-nums">
                                                {formatCurrency(
                                                    quotation.total,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {renderActions(
                                                        quotation,
                                                        true,
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Celular y tablet: una tarjeta por cotización en vez de la tabla */}
                        <div className="grid gap-3 md:grid-cols-2 xl:hidden">
                            {quotations.data.length === 0 && (
                                <div className="rounded-2xl border border-border/80 bg-card md:col-span-2">
                                    <EmptyState
                                        icon={FileText}
                                        title="No se encontraron cotizaciones"
                                        description={
                                            hasActiveFilters
                                                ? 'Prueba cambiando los filtros o el término de búsqueda.'
                                                : 'Crea tu primera propuesta comercial para comenzar.'
                                        }
                                    />
                                </div>
                            )}
                            {quotations.data.map((quotation) => (
                                <div
                                    key={quotation.id}
                                    className="space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-shadow hover:shadow-sm"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <Link
                                                href={show(quotation.id)}
                                                className="font-mono text-xs font-semibold text-primary hover:underline"
                                            >
                                                {quotation.folio}
                                            </Link>
                                            {quotation.title && (
                                                <p className="mt-0.5 text-sm font-semibold text-foreground">
                                                    {quotation.title}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                {quotation.client.name}
                                            </p>
                                        </div>
                                        <QuotationStatusBadge
                                            status={quotation.status}
                                        />
                                    </div>

                                    <div className="flex items-end justify-between gap-3 text-xs text-muted-foreground">
                                        <span className="tabular-nums">
                                            {formatDate(quotation.issue_date)}
                                        </span>
                                        <div className="text-right">
                                            <p className="text-base font-semibold text-foreground tabular-nums">
                                                {formatCurrency(
                                                    quotation.total,
                                                )}
                                            </p>
                                            <p className="tabular-nums">
                                                Neto{' '}
                                                {formatCurrency(
                                                    quotation.subtotal,
                                                )}{' '}
                                                · IVA{' '}
                                                {formatCurrency(
                                                    quotation.tax_amount,
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
                                        {renderActions(quotation)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                <Pagination paginated={quotations} />
            </div>
        </>
    );
}

QuotationsIndex.layout = { breadcrumbs };
