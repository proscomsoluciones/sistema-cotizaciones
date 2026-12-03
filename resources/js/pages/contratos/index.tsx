import { Head, Link, router } from '@inertiajs/react';
import { Download, Eye } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/date';
import { download, index, show } from '@/routes/contratos';
import type { BreadcrumbItem } from '@/types';
import type { Contract } from '@/types/models';
import type { Paginated } from '@/types/pagination';

type Props = {
    contracts: Paginated<Contract>;
    filters: { search?: string };
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Contratos', href: index() }];

export default function ContractsIndex({ contracts, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        router.get(
            index().url,
            { search },
            { preserveState: true, replace: true },
        );
    }

    return (
        <>
            <Head title="Contratos" />

            <div className="space-y-6 p-4 md:p-6">
                <Heading
                    title="Contratos"
                    description="Contratos generados a partir de cotizaciones aprobadas por los clientes"
                />

                <form onSubmit={submitSearch} className="flex max-w-sm gap-2">
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar por número o cliente..."
                        className="bg-card"
                    />
                    <Button type="submit" variant="secondary">
                        Buscar
                    </Button>
                </form>

                <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs lg:block dark:border-slate-800/80">
                    <Table>
                        <TableHeader>
                            <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Número
                                </TableHead>
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Cliente
                                </TableHead>
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Cotización
                                </TableHead>
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Vigencia (Inicio / Término)
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Total
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Saldo pendiente
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Acciones
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {contracts.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="py-12 text-center text-slate-500"
                                    >
                                        Todavía no se ha generado ningún
                                        contrato.
                                    </TableCell>
                                </TableRow>
                            )}
                            {contracts.data.map((contract) => (
                                <TableRow
                                    key={contract.id}
                                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                                >
                                    <TableCell className="font-bold text-slate-900 dark:text-slate-100">
                                        {contract.contract_number}
                                    </TableCell>
                                    <TableCell className="min-w-36 font-medium whitespace-normal text-slate-700 dark:text-slate-300">
                                        {contract.client?.name}
                                    </TableCell>
                                    <TableCell className="text-xs text-slate-500">
                                        {contract.quotation?.folio}
                                    </TableCell>
                                    <TableCell className="text-xs font-medium text-slate-500">
                                        {formatDate(contract.start_date)}
                                        {contract.end_date
                                            ? ` al ${formatDate(contract.end_date)}`
                                            : ''}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold text-slate-900 dark:text-slate-100">
                                        {formatCurrency(contract.total_amount)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <PendingBalance contract={contract} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <ContractActions
                                                contract={contract}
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
                        <div className="rounded-2xl border border-slate-200/80 bg-card p-8 text-center text-sm text-slate-500 md:col-span-2 dark:border-slate-800/80">
                            Todavía no se ha generado ningún contrato.
                        </div>
                    )}
                    {contracts.data.map((contract) => (
                        <div
                            key={contract.id}
                            className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <Link
                                        href={show(contract.id)}
                                        className="font-bold text-slate-900 hover:underline dark:text-slate-100"
                                    >
                                        {contract.contract_number}
                                    </Link>
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                        {contract.client?.name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Cotiz. {contract.quotation?.folio} ·{' '}
                                        {formatDate(contract.start_date)}
                                        {contract.end_date
                                            ? ` al ${formatDate(contract.end_date)}`
                                            : ''}
                                    </p>
                                </div>
                                <p className="shrink-0 font-semibold text-slate-900 dark:text-slate-100">
                                    {formatCurrency(contract.total_amount)}
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                                <span>Saldo pendiente</span>
                                <PendingBalance contract={contract} />
                            </div>

                            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/60">
                                <ContractActions contract={contract} />
                            </div>
                        </div>
                    ))}
                </div>

                <Pagination paginated={contracts} />
            </div>
        </>
    );
}

ContractsIndex.layout = { breadcrumbs };

function PendingBalance({ contract }: { contract: Contract }) {
    if (contract.payments.length === 0) {
        return <span className="text-xs text-slate-400">Sin plan</span>;
    }

    if (contract.pending_total === 0) {
        return (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{' '}
                Pagado
            </span>
        );
    }

    return (
        <span className="font-medium text-slate-900 dark:text-slate-100">
            {formatCurrency(contract.pending_total)}
        </span>
    );
}

/** Botones de cada contrato: se usan en la tabla (escritorio) y en la tarjeta (celular). */
function ContractActions({ contract }: { contract: Contract }) {
    return (
        <>
            <Button
                variant="secondary"
                size="sm"
                asChild
                className="gap-1.5 font-medium shadow-2xs"
            >
                <Link href={show(contract.id)}>
                    <Eye className="h-3.5 w-3.5" /> Ver Detalle
                </Link>
            </Button>
            <Button
                variant="outline"
                size="sm"
                asChild
                className="gap-1.5 shadow-2xs"
            >
                <a href={download(contract.id).url}>
                    <Download className="h-3.5 w-3.5" /> PDF
                </a>
            </Button>
        </>
    );
}
