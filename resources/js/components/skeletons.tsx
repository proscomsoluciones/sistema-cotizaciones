import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const WIDTH_CYCLE = ['w-20', 'w-44', 'w-24', 'w-28', 'w-20', 'w-24'];

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: count }).map((_, index) => (
                <Card
                    key={index}
                    className="border-slate-200/80 bg-card p-5 shadow-xs dark:border-slate-800/80"
                >
                    <div className="flex items-center justify-between">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-10 w-10 rounded-xl" />
                    </div>
                    <div className="mt-4 space-y-2">
                        <Skeleton className="h-7 w-24" />
                    </div>
                </Card>
            ))}
        </div>
    );
}

export function TableSkeleton({
    rows = 6,
    columns = 6,
    withMobileCards = true,
}: {
    rows?: number;
    columns?: number;
    withMobileCards?: boolean;
}) {
    return (
        <>
            <div
                className={
                    withMobileCards
                        ? 'hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs lg:block dark:border-slate-800/80'
                        : 'overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-xs dark:border-slate-800/80'
                }
            >
                <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 dark:border-slate-800/60 dark:bg-slate-900/60">
                    <div className="flex items-center justify-between gap-4">
                        {Array.from({ length: columns }).map((_, col) => (
                            <Skeleton
                                key={col}
                                className={`h-3 ${col === 1 ? 'w-32' : 'w-16'}`}
                            />
                        ))}
                    </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {Array.from({ length: rows }).map((_, row) => (
                        <div
                            key={row}
                            className="flex items-center justify-between gap-4 px-4 py-3.5"
                        >
                            {Array.from({ length: columns }).map((_, col) => (
                                <Skeleton
                                    key={col}
                                    className={`h-4 ${WIDTH_CYCLE[(row + col) % WIDTH_CYCLE.length]}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {withMobileCards && (
                <div className="grid gap-3 md:grid-cols-2 lg:hidden">
                    {Array.from({ length: Math.min(rows, 4) }).map((_, i) => (
                        <div
                            key={i}
                            className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-4 shadow-xs dark:border-slate-800/80"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-3.5 w-44" />
                                </div>
                                <Skeleton className="h-6 w-20 rounded-full" />
                            </div>
                            <div className="flex items-end justify-between pt-1">
                                <Skeleton className="h-3 w-20" />
                                <Skeleton className="h-5 w-24" />
                            </div>
                            <div className="flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/60">
                                <Skeleton className="h-8 w-24 rounded-lg" />
                                <Skeleton className="h-8 w-20 rounded-lg" />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}

export function PageSkeleton() {
    return (
        <div
            aria-busy="true"
            aria-label="Cargando contenido"
            className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6"
        >
            {/* Cabecera */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-2">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="h-4 w-80 max-w-full" />
                </div>
                <Skeleton className="h-9.5 w-40 rounded-xl" />
            </div>

            {/* Tarjetas resumen */}
            <StatCardsSkeleton count={4} />

            {/* Barra de filtros */}
            <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-9.5 w-72 rounded-xl" />
                <Skeleton className="h-9.5 w-44 rounded-xl" />
            </div>

            {/* Tabla principal */}
            <TableSkeleton rows={6} columns={6} />
        </div>
    );
}
