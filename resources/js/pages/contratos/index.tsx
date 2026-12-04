import { Head, Link, router } from '@inertiajs/react';
import { Download, Eye, FileSignature, RotateCcw } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { TableSkeleton } from '@/components/skeletons';
import { Button } from '@/components/ui/button';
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
import { download, index, show } from '@/routes/contratos';
import { show as showQuotation } from '@/routes/cotizaciones';
import type { BreadcrumbItem } from '@/types';
import type { Contract } from '@/types/models';
import type { Paginated } from '@/types/pagination';

type Props = {
    contracts: Paginated<Contract>;
    filters: { search?: string };
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Contratos', href: index() }];

const HEAD_CLASS =
    'py-3.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';

export default function ContractsIndex({ contracts, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const { isFiltering } = useNavigationLoading();

    const hasActiveFilters = Boolean(filters.search);

    function applySearch(nextSearch: string) {
        router.get(
            index().url,
            { search: nextSearch },
            { preserveState: true, replace: true },
        );
    }

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        applySearch(search);
    }

    function clearFilters() {
        setSearch('');
        router.get(index().url, {}, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Contratos" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <Heading
                    title="Contratos"
                    description="Contratos generados a partir de cotizaciones aprobadas por los clientes"
                />

                <div className="flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={submitSearch}
                        className="flex w-full max-w-md items-center gap-2 rounded-2xl border border-border/70 bg-card/80 p-1.5 shadow-2xs"
                    >
                        <SearchInput
                            value={search}
                            onChange={setSearch}
                            onClear={clearFilters}
                            placeholder="Buscar por número o cliente..."
                            className="[&_input]:border-0 [&_input]:bg-transparent [&_input]:shadow-none [&_input]:focus-visible:ring-0"
                        />
                        <Button
                            type="submit"
                            variant="secondary"
                            size="sm"
                            className="h-8 rounded-xl px-3.5"
                        >
                            Buscar
                        </Button>
                    </form>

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
                    <TableSkeleton rows={6} columns={7} />
                ) : (
                    <>
                        <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs lg:block">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-b border-border/60 bg-muted/40 hover:bg-muted/40">
                                        <TableHead className={HEAD_CLASS}>
                                            Número
                                        </TableHead>
                                        <TableHead className={HEAD_CLASS}>
                                            Cliente
                                        </TableHead>
                                        <TableHead className={HEAD_CLASS}>
                                            Cotización
                                        </TableHead>
                                        <TableHead className={HEAD_CLASS}>
                                            Vigencia (Inicio / Término)
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            Total
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            Saldo pendiente
                                        </TableHead>
                                        <TableHead
                                            className={`${HEAD_CLASS} text-right`}
                                        >
                                            Acciones
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {contracts.data.length === 0 && (
                                        <TableRow className="hover:bg-transparent">
                                            <TableCell colSpan={7}>
                                                <EmptyState
                                                    icon={FileSignature}
                                                    title={
                                                        hasActiveFilters
                                                            ? 'No se encontraron contratos'
                                                            : 'Todavía no se ha generado ningún contrato'
                                                    }
                                                    description={
                                                        hasActiveFilters
                                                            ? 'Prueba con otro número de contrato o cliente.'
                                                            : 'Los contratos aparecen automáticamente cuando un cliente aprueba una cotización.'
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
                                                                Limpiar búsqueda
                                                            </Button>
                                                        ) : undefined
                                                    }
                                                />
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {contracts.data.map((contract) => (
                                        <TableRow
                                            key={contract.id}
                                            className="transition-colors hover:bg-muted/35"
                                        >
                                            <TableCell className="font-mono text-xs font-semibold tabular-nums">
                                                <Link
                                                    href={show(contract.id)}
                                                    className="rounded-md bg-muted/70 px-2 py-1 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                                                >
                                                    {contract.contract_number}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="min-w-36 font-medium whitespace-normal text-foreground">
                                                {contract.client?.name}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                                                {contract.quotation?.id ? (
                                                    <Link
                                                        href={showQuotation(
                                                            contract.quotation
                                                                .id,
                                                        )}
                                                        className="hover:text-foreground hover:underline"
                                                    >
                                                        {
                                                            contract.quotation
                                                                .folio
                                                        }
                                                    </Link>
                                                ) : (
                                                    contract.quotation?.folio
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs font-medium text-muted-foreground tabular-nums">
                                                {formatDate(
                                                    contract.start_date,
                                                )}
                                                {contract.end_date
                                                    ? ` al ${formatDate(contract.end_date)}`
                                                    : ''}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-foreground tabular-nums">
                                                {formatCurrency(
                                                    contract.total_amount,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                <PendingBalance
                                                    contract={contract}
                                                />
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <ContractActions
                                                        contract={contract}
                                                        compact
                                                    />
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Celular y tablet: una tarjeta por contrato en vez de la tabla */}
                        <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                            {contracts.data.length === 0 && (
                                <div className="rounded-2xl border border-border/80 bg-card md:col-span-2">
                                    <EmptyState
                                        icon={FileSignature}
                                        title="Todavía no se ha generado ningún contrato"
                                    />
                                </div>
                            )}
                            {contracts.data.map((contract) => (
                                <div
                                    key={contract.id}
                                    className="space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <Link
                                                href={show(contract.id)}
                                                className="font-mono text-xs font-semibold text-primary hover:underline"
                                            >
                                                {contract.contract_number}
                                            </Link>
                                            <p className="mt-0.5 text-sm font-semibold text-foreground">
                                                {contract.client?.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground tabular-nums">
                                                Cotiz.{' '}
                                                {contract.quotation?.folio} ·{' '}
                                                {formatDate(
                                                    contract.start_date,
                                                )}
                                                {contract.end_date
                                                    ? ` al ${formatDate(contract.end_date)}`
                                                    : ''}
                                            </p>
                                        </div>
                                        <p className="shrink-0 font-semibold text-foreground tabular-nums">
                                            {formatCurrency(
                                                contract.total_amount,
                                            )}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                                        <span>Saldo pendiente</span>
                                        <PendingBalance contract={contract} />
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
                                        <ContractActions contract={contract} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                <Pagination paginated={contracts} />
            </div>
        </>
    );
}

ContractsIndex.layout = { breadcrumbs };

function PendingBalance({ contract }: { contract: Contract }) {
    if (contract.payments.length === 0) {
        return <span className="text-xs text-muted-foreground">Sin plan</span>;
    }

    if (contract.pending_total === 0) {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-0.5 text-xs font-medium text-emerald-700 shadow-2xs dark:border-emerald-800/70 dark:bg-emerald-950/80 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Pagado
            </span>
        );
    }

    return (
        <span className="font-medium text-foreground tabular-nums">
            {formatCurrency(contract.pending_total)}
        </span>
    );
}

/** Botones de cada contrato: compactos con tooltip en escritorio y con texto en tarjeta móvil. */
function ContractActions({
    contract,
    compact = false,
}: {
    contract: Contract;
    compact?: boolean;
}) {
    return (
        <>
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
                        aria-label="Ver detalle del contrato"
                    >
                        <Link href={show(contract.id)}>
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
                        aria-label="Descargar contrato PDF"
                    >
                        <a href={download(contract.id).url}>
                            <Download className="h-3.5 w-3.5" />
                        </a>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>Descargar PDF</TooltipContent>
            </Tooltip>
        </>
    );
}
