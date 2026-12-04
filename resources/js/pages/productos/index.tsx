import { Head, router } from '@inertiajs/react';
import { Box, Package, Pencil, Repeat, RotateCcw, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { EmptyState } from '@/components/empty-state';
import Heading from '@/components/heading';
import Pagination from '@/components/pagination';
import { ProductDialog } from '@/components/product-dialog';
import { SearchInput } from '@/components/search-input';
import { TableSkeleton } from '@/components/skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { destroy, index } from '@/routes/productos';
import type { BreadcrumbItem } from '@/types';
import type { CategoryOption, Product } from '@/types/models';
import type { Paginated } from '@/types/pagination';

type ProductRow = Product & { quotations_count: number };

type Props = {
    products: Paginated<ProductRow>;
    filters: {
        search?: string;
        status?: 'active' | 'inactive' | null;
        category?: string | null;
        type?: 'service' | 'product' | null;
    };
    categories: CategoryOption[];
};

/** Categoría, tipo y recurrencia como etiquetas pequeñas bajo el nombre. */
function ProductTags({
    product,
    categories,
}: {
    product: ProductRow;
    categories: CategoryOption[];
}) {
    const category = categories.find((c) => c.value === product.category);

    return (
        <div className="mt-1 flex flex-wrap gap-1">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {category?.label ?? 'Sin categoría'}
            </span>
            {product.type === 'product' && (
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                    <Box className="h-3 w-3" /> Producto
                </span>
            )}
            {product.recurring && (
                <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-1.5 py-0.5 text-[11px] text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
                    <Repeat className="h-3 w-3" /> Recurrente
                </span>
            )}
        </div>
    );
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Productos', href: index() }];

const headClass =
    'py-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

function StatusBadge({ active }: { active: boolean }) {
    return (
        <Badge
            variant={active ? 'default' : 'secondary'}
            className={
                active
                    ? 'border-emerald-300 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : ''
            }
        >
            {active ? 'Activo' : 'Inactivo'}
        </Badge>
    );
}

function usageText(count: number) {
    if (count === 0) {
        return 'Sin uso';
    }

    return count === 1 ? '1 cotización' : `${count} cotizaciones`;
}

function Actions({
    product,
    categories,
}: {
    product: ProductRow;
    categories: CategoryOption[];
}) {
    const used = product.quotations_count;

    return (
        <div className="flex justify-end gap-1.5">
            <ProductDialog
                product={product}
                categories={categories}
                trigger={
                    <Button variant="ghost" size="icon" title="Editar producto">
                        <Pencil className="h-4 w-4" />
                    </Button>
                }
            />
            <ConfirmDeleteDialog
                trigger={
                    <Button
                        variant="ghost"
                        size="icon"
                        title="Eliminar producto"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                }
                title={`Eliminar ${product.name}`}
                description={
                    used > 0
                        ? `Está en ${usageText(used)}; esas cotizaciones conservan su detalle, pero se pierde el vínculo con el catálogo. Si ya no lo ofreces, es mejor editarlo y dejarlo inactivo. Esta acción no se puede deshacer.`
                        : 'Esta acción no se puede deshacer.'
                }
                url={destroy(product.id).url}
            />
        </div>
    );
}

export default function ProductsIndex({
    products,
    filters,
    categories,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const { isFiltering } = useNavigationLoading();
    const hasActiveFilters = Boolean(
        filters.search || filters.status || filters.category || filters.type,
    );
    // La columna de código solo se muestra si algún producto lo tiene
    const showSku = products.data.some((product) => product.sku);

    function applyFilters(
        next: Partial<{
            search: string;
            status: string;
            category: string;
            type: string;
        }>,
    ) {
        router.get(
            index().url,
            {
                search,
                status: filters.status ?? '',
                category: filters.category ?? '',
                type: filters.type ?? '',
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
        router.get(index().url, {}, { preserveState: true, replace: true });
    }

    const empty =
        'No hay productos o servicios registrados que coincidan con la búsqueda.';

    return (
        <>
            <Head title="Productos" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="Catálogo de Productos y Servicios"
                        description="Administra los ítems predefinidos para agilizar tus cotizaciones"
                    />
                    <ProductDialog categories={categories} />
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
                            placeholder="Buscar por nombre..."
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
                            <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            <SelectItem value="active">Activos</SelectItem>
                            <SelectItem value="inactive">Inactivos</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={filters.category ?? 'all'}
                        onValueChange={(value) =>
                            applyFilters({
                                category: value === 'all' ? '' : value,
                            })
                        }
                    >
                        <SelectTrigger className="h-9.5 w-56 bg-card">
                            <SelectValue placeholder="Todas las categorías" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                Todas las categorías
                            </SelectItem>
                            {categories.map((category) => (
                                <SelectItem
                                    key={category.value}
                                    value={category.value}
                                >
                                    {category.label}
                                </SelectItem>
                            ))}
                            <SelectItem value="none">Sin categoría</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={filters.type ?? 'all'}
                        onValueChange={(value) =>
                            applyFilters({ type: value === 'all' ? '' : value })
                        }
                    >
                        <SelectTrigger className="h-9.5 w-52 bg-card">
                            <SelectValue placeholder="Servicios y productos" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                Servicios y productos
                            </SelectItem>
                            <SelectItem value="service">Servicios</SelectItem>
                            <SelectItem value="product">
                                Productos físicos
                            </SelectItem>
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
                    <TableSkeleton rows={6} columns={6} />
                ) : (
                    <>
                        {/* Escritorio: tabla */}
                        <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs md:block">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-b border-border/60 bg-muted/40 hover:bg-muted/40">
                                        <TableHead className={headClass}>
                                            Nombre
                                        </TableHead>
                                        {showSku && (
                                            <TableHead className={headClass}>
                                                Código
                                            </TableHead>
                                        )}
                                        <TableHead className={headClass}>
                                            Precio neto
                                        </TableHead>
                                        <TableHead className={headClass}>
                                            Unidad
                                        </TableHead>
                                        <TableHead className={headClass}>
                                            Usado en
                                        </TableHead>
                                        <TableHead className={headClass}>
                                            Estado
                                        </TableHead>
                                        <TableHead
                                            className={`${headClass} text-right`}
                                        >
                                            Acciones
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {products.data.length === 0 && (
                                        <TableRow className="hover:bg-transparent">
                                            <TableCell colSpan={7}>
                                                <EmptyState
                                                    icon={Package}
                                                    title="No se encontraron productos"
                                                    description={empty}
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
                                                        ) : undefined
                                                    }
                                                />
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {products.data.map((product) => (
                                        <TableRow
                                            key={product.id}
                                            className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                                        >
                                            <TableCell className="min-w-56 whitespace-normal">
                                                <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {product.name}
                                                </p>
                                                <ProductTags
                                                    product={product}
                                                    categories={categories}
                                                />
                                                {product.description && (
                                                    <p
                                                        className="mt-0.5 line-clamp-1 text-xs text-slate-500"
                                                        title={
                                                            product.description
                                                        }
                                                    >
                                                        {product.description}
                                                    </p>
                                                )}
                                            </TableCell>
                                            {showSku && (
                                                <TableCell className="font-mono text-xs text-slate-500">
                                                    {product.sku ?? '—'}
                                                </TableCell>
                                            )}
                                            <TableCell className="font-medium text-foreground tabular-nums">
                                                {formatCurrency(
                                                    product.unit_price,
                                                )}
                                            </TableCell>
                                            <TableCell className="text-xs text-slate-500">
                                                {product.unit}
                                            </TableCell>
                                            <TableCell
                                                className={`text-xs ${product.quotations_count ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'}`}
                                            >
                                                {usageText(
                                                    product.quotations_count,
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge
                                                    active={product.active}
                                                />
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Actions
                                                    product={product}
                                                    categories={categories}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Celular: tarjetas */}
                        <div className="space-y-3 md:hidden">
                            {products.data.length === 0 && (
                                <div className="rounded-2xl border border-slate-200/80 bg-card p-8 text-center text-sm text-slate-500 dark:border-slate-800/80">
                                    {empty}
                                </div>
                            )}
                            {products.data.map((product) => (
                                <div
                                    key={product.id}
                                    className="space-y-2 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                {product.name}
                                            </p>
                                            <ProductTags
                                                product={product}
                                                categories={categories}
                                            />
                                            {product.description && (
                                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                                    {product.description}
                                                </p>
                                            )}
                                        </div>
                                        <StatusBadge active={product.active} />
                                    </div>

                                    <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-2 dark:border-slate-800/60">
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                                                {formatCurrency(
                                                    product.unit_price,
                                                )}{' '}
                                                <span className="text-xs font-normal text-slate-500">
                                                    neto / {product.unit}
                                                </span>
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {[
                                                    product.sku,
                                                    usageText(
                                                        product.quotations_count,
                                                    ),
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        </div>
                                        <Actions
                                            product={product}
                                            categories={categories}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                <Pagination paginated={products} />
            </div>
        </>
    );
}

ProductsIndex.layout = { breadcrumbs };
