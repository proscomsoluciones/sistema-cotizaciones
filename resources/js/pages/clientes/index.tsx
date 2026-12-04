import { Head, Link, router } from '@inertiajs/react';
import { Eye, Pencil, RotateCcw, Trash2, Users } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { ClientDialog } from '@/components/client-dialog';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { EmptyState } from '@/components/empty-state';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { TableSkeleton } from '@/components/skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { destroy, index, show } from '@/routes/clientes';
import type { BreadcrumbItem } from '@/types';
import type { Client } from '@/types/models';
import type { Paginated } from '@/types/pagination';

type Props = {
    clients: Paginated<Client>;
    filters: { search?: string };
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Clientes', href: index() }];

const HEAD_CLASS =
    'py-3.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase';

export default function ClientsIndex({ clients, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const { isFiltering } = useNavigationLoading();

    const hasActiveFilters = Boolean(filters.search);

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        router.get(
            index().url,
            { search },
            { preserveState: true, replace: true },
        );
    }

    function clearFilters() {
        setSearch('');
        router.get(index().url, {}, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Clientes" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="Clientes"
                        description="Administra tu cartera de clientes y representantes legales"
                    />
                    <ClientDialog />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={submitSearch}
                        className="flex w-full max-w-md items-center gap-2 rounded-2xl border border-border/70 bg-card/80 p-1.5 shadow-2xs"
                    >
                        <SearchInput
                            value={search}
                            onChange={setSearch}
                            onClear={clearFilters}
                            placeholder="Buscar por nombre o email..."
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
                    <TableSkeleton
                        rows={6}
                        columns={5}
                        withMobileCards={false}
                    />
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-b border-border/60 bg-muted/40 hover:bg-muted/40">
                                    <TableHead className={HEAD_CLASS}>
                                        Nombre / Empresa
                                    </TableHead>
                                    <TableHead
                                        className={`hidden md:table-cell ${HEAD_CLASS}`}
                                    >
                                        Email
                                    </TableHead>
                                    <TableHead
                                        className={`hidden md:table-cell ${HEAD_CLASS}`}
                                    >
                                        Teléfono
                                    </TableHead>
                                    <TableHead
                                        className={`hidden md:table-cell ${HEAD_CLASS}`}
                                    >
                                        Cotizaciones
                                    </TableHead>
                                    <TableHead
                                        className={`${HEAD_CLASS} text-right`}
                                    >
                                        Acciones
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {clients.data.length === 0 && (
                                    <TableRow className="hover:bg-transparent">
                                        <TableCell colSpan={5}>
                                            <EmptyState
                                                icon={Users}
                                                title="No se encontraron clientes"
                                                description={
                                                    hasActiveFilters
                                                        ? 'Prueba con otro nombre o correo electrónico.'
                                                        : 'Agrega tu primer cliente para asociarlo a tus cotizaciones.'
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
                                {clients.data.map((client) => (
                                    <TableRow
                                        key={client.id}
                                        className="transition-colors hover:bg-muted/35"
                                    >
                                        <TableCell className="font-semibold whitespace-normal">
                                            <Link
                                                href={show(client.id)}
                                                className="text-foreground hover:text-primary hover:underline"
                                            >
                                                {client.name}
                                            </Link>
                                            <p className="mt-0.5 text-xs font-normal break-all text-muted-foreground md:hidden">
                                                {[client.email, client.phone]
                                                    .filter(Boolean)
                                                    .join(' · ') ||
                                                    'Sin contacto'}{' '}
                                                · {client.quotations_count ?? 0}{' '}
                                                cotiz.
                                            </p>
                                        </TableCell>
                                        <TableCell className="hidden text-muted-foreground md:table-cell">
                                            {client.email ?? '—'}
                                        </TableCell>
                                        <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                                            {client.phone ?? '—'}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <Badge
                                                variant="secondary"
                                                className="rounded-full font-medium tabular-nums"
                                            >
                                                {client.quotations_count ?? 0}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 rounded-lg"
                                                    title="Ver ficha del cliente"
                                                    asChild
                                                >
                                                    <Link
                                                        href={show(client.id)}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                                <ClientDialog
                                                    client={client}
                                                    trigger={
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 rounded-lg"
                                                            title="Editar cliente"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>
                                                    }
                                                />
                                                <ConfirmDeleteDialog
                                                    trigger={
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                            title="Eliminar cliente"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    }
                                                    title={`Eliminar a ${client.name}`}
                                                    description="Esta acción no se puede deshacer. No se podrá eliminar si tiene cotizaciones asociadas."
                                                    url={destroy(client.id).url}
                                                />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <Pagination paginated={clients} />
            </div>
        </>
    );
}

ClientsIndex.layout = {
    breadcrumbs,
};
