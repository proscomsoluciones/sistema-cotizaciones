import { Head, Link, router } from '@inertiajs/react';
import { CopyPlus, Download, Eye, Plus, Send, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import { QuotationStatusBadge } from '@/components/quotation-status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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
import { formatCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/date';
import {
    create,
    destroy,
    duplicate,
    index,
    pdf,
    send,
    show,
} from '@/routes/cotizaciones';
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

export default function QuotationsIndex({
    quotations,
    filters,
    statuses,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [sendingId, setSendingId] = useState<number | null>(null);
    const [duplicatingId, setDuplicatingId] = useState<number | null>(null);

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

    function duplicateQuotation(id: number) {
        setDuplicatingId(id);
        router.post(
            duplicate(id).url,
            {},
            { onFinish: () => setDuplicatingId(null) },
        );
    }

    function sendQuotation(id: number) {
        setSendingId(id);
        router.post(
            send(id).url,
            {},
            { preserveScroll: true, onFinish: () => setSendingId(null) },
        );
    }

    /** Botones de cada cotización: se usan en la tabla (escritorio) y en la tarjeta (celular). */
    function renderActions(quotation: QuotationRow) {
        return (
            <>
                {(quotation.status === 'draft' ||
                    quotation.status === 'sent') && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 shadow-2xs"
                        disabled={sendingId === quotation.id}
                        onClick={() => sendQuotation(quotation.id)}
                    >
                        {sendingId === quotation.id ? (
                            <Spinner className="h-3.5 w-3.5" />
                        ) : (
                            <Send className="h-3.5 w-3.5" />
                        )}
                        {quotation.status === 'sent' ? 'Reenviar' : 'Enviar'}
                    </Button>
                )}
                <Button
                    variant="secondary"
                    size="sm"
                    asChild
                    className="gap-1.5 font-medium shadow-2xs"
                >
                    <Link href={show(quotation.id)}>
                        <Eye className="h-3.5 w-3.5" /> Ver Detalle
                    </Link>
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="gap-1.5 shadow-2xs"
                >
                    <a
                        href={pdf(quotation.id).url}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Download className="h-3.5 w-3.5" /> PDF
                    </a>
                </Button>
                {/* Duplicar pide confirmación: crea una cotización nueva */}
                <Dialog>
                    <DialogTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Duplicar cotización"
                            disabled={duplicatingId === quotation.id}
                        >
                            {duplicatingId === quotation.id ? (
                                <Spinner className="h-3.5 w-3.5" />
                            ) : (
                                <CopyPlus className="h-3.5 w-3.5" />
                            )}
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogTitle>Duplicar {quotation.folio}</DialogTitle>
                        <DialogDescription>
                            Se creará una cotización nueva en borrador con las
                            mismas etapas y montos, y se abrirá para editarla.
                        </DialogDescription>
                        <DialogFooter className="gap-2">
                            <DialogClose asChild>
                                <Button variant="secondary">Cancelar</Button>
                            </DialogClose>
                            <DialogClose asChild>
                                <Button
                                    onClick={() =>
                                        duplicateQuotation(quotation.id)
                                    }
                                >
                                    Duplicar
                                </Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
                {!quotation.contract_exists && (
                    <ConfirmDeleteDialog
                        trigger={
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-500 hover:text-red-600"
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

            <div className="space-y-6 p-4 md:p-6">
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

                <div className="flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={submitSearch}
                        className="flex max-w-sm gap-2"
                    >
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar por folio o cliente..."
                            className="bg-card"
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
                        <SelectTrigger className="w-48 bg-card">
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
                </div>

                <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs xl:block dark:border-slate-800/80">
                    <Table>
                        <TableHeader>
                            <TableRow className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800/60 dark:bg-slate-900/60">
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Folio
                                </TableHead>
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Cotización / Cliente
                                </TableHead>
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Fecha
                                </TableHead>
                                <TableHead className="py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Estado
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Neto
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    IVA
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Total
                                </TableHead>
                                <TableHead className="py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    Acciones
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {quotations.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={8}
                                        className="py-12 text-center text-slate-500"
                                    >
                                        No hay cotizaciones que coincidan con la
                                        búsqueda.
                                    </TableCell>
                                </TableRow>
                            )}
                            {quotations.data.map((quotation) => (
                                <TableRow
                                    key={quotation.id}
                                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                                >
                                    <TableCell className="font-bold text-slate-900 dark:text-slate-100">
                                        {quotation.folio}
                                    </TableCell>
                                    <TableCell className="min-w-36 whitespace-normal">
                                        {/* El título identifica la cotización; el cliente va debajo (las antiguas no tienen título) */}
                                        {quotation.title ? (
                                            <>
                                                <Link
                                                    href={show(quotation.id)}
                                                    className="font-semibold text-slate-900 hover:underline dark:text-slate-100"
                                                >
                                                    {quotation.title}
                                                </Link>
                                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                    {quotation.client.name}
                                                </p>
                                            </>
                                        ) : (
                                            <span className="font-medium text-slate-700 dark:text-slate-300">
                                                {quotation.client.name}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-xs font-medium text-slate-500">
                                        {formatDate(quotation.issue_date)}
                                    </TableCell>
                                    <TableCell>
                                        <QuotationStatusBadge
                                            status={quotation.status}
                                        />
                                    </TableCell>
                                    <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                                        {formatCurrency(quotation.subtotal)}
                                    </TableCell>
                                    <TableCell className="text-right text-xs font-medium text-slate-500">
                                        {formatCurrency(quotation.tax_amount)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold text-slate-900 dark:text-slate-100">
                                        {formatCurrency(quotation.total)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            {renderActions(quotation)}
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
                        <div className="rounded-2xl border border-slate-200/80 bg-card p-8 text-center text-sm text-slate-500 md:col-span-2 dark:border-slate-800/80">
                            No hay cotizaciones que coincidan con la búsqueda.
                        </div>
                    )}
                    {quotations.data.map((quotation) => (
                        <div
                            key={quotation.id}
                            className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <Link
                                        href={show(quotation.id)}
                                        className="font-bold text-slate-900 hover:underline dark:text-slate-100"
                                    >
                                        {quotation.folio}
                                    </Link>
                                    {quotation.title && (
                                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            {quotation.title}
                                        </p>
                                    )}
                                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                        {quotation.client.name}
                                    </p>
                                </div>
                                <QuotationStatusBadge
                                    status={quotation.status}
                                />
                            </div>

                            <div className="flex items-end justify-between gap-3 text-xs text-slate-500">
                                <span>{formatDate(quotation.issue_date)}</span>
                                <div className="text-right">
                                    <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        {formatCurrency(quotation.total)}
                                    </p>
                                    <p>
                                        Neto{' '}
                                        {formatCurrency(quotation.subtotal)} ·
                                        IVA{' '}
                                        {formatCurrency(quotation.tax_amount)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/60">
                                {renderActions(quotation)}
                            </div>
                        </div>
                    ))}
                </div>

                <Pagination paginated={quotations} />
            </div>
        </>
    );
}

QuotationsIndex.layout = { breadcrumbs };
