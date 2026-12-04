import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Clock,
    FileCheck2,
    FileSignature,
    FileText,
    Plus,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import Heading from '@/components/heading';
import { QuotationStatusBadge } from '@/components/quotation-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { dashboard } from '@/routes';
import { index as contratosIndex } from '@/routes/contratos';
import {
    create as createQuotation,
    index as cotizacionesIndex,
    show,
} from '@/routes/cotizaciones';
import { index as pagosIndex } from '@/routes/pagos';
import type { Quotation } from '@/types/models';

type Stats = {
    pending: number;
    approvedThisMonth: number;
    contractsTotal: number;
    approvedTotalValue: number;
};

export default function Dashboard({
    stats,
    recentQuotations,
}: {
    stats: Stats;
    recentQuotations: Quotation[];
}) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="Panel de Control"
                        description="Resumen general de cotizaciones, contratos y estado de gestión de Proscom."
                    />
                    <Button asChild className="gap-2 shadow-xs">
                        <Link href={createQuotation()}>
                            <Plus className="h-4 w-4" /> Nueva cotización
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={Clock}
                        label="Cotizaciones pendientes"
                        value={stats.pending}
                        color="from-amber-500 to-amber-600"
                        href={`${cotizacionesIndex().url}?status=sent`}
                    />
                    <StatCard
                        icon={FileCheck2}
                        label="Aprobadas este mes"
                        value={stats.approvedThisMonth}
                        color="from-emerald-500 to-teal-600"
                        href={`${cotizacionesIndex().url}?status=approved`}
                    />
                    <StatCard
                        icon={FileSignature}
                        label="Contratos generados"
                        value={stats.contractsTotal}
                        color="from-[#0A2540] to-slate-800"
                        href={contratosIndex().url}
                    />
                    <StatCard
                        icon={Wallet}
                        label="Valor total aprobado"
                        value={formatCurrency(stats.approvedTotalValue)}
                        color="from-blue-600 to-indigo-700"
                        href={pagosIndex().url}
                    />
                </div>

                <Card className="overflow-hidden border-border/80 py-0 shadow-xs">
                    <CardHeader className="border-b border-border/60 bg-muted/35 px-6 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <CardTitle className="text-base font-semibold text-foreground">
                                    Cotizaciones Recientes
                                </CardTitle>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Últimas propuestas emitidas en la plataforma
                                </p>
                            </div>
                            <Button
                                asChild
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <Link href={cotizacionesIndex()}>
                                    Ver todas{' '}
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-b border-border/60 bg-muted/40 hover:bg-muted/40">
                                    <TableHead className="py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Folio
                                    </TableHead>
                                    <TableHead className="py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Cotización / Cliente
                                    </TableHead>
                                    <TableHead className="hidden py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase md:table-cell">
                                        Fecha
                                    </TableHead>
                                    <TableHead className="hidden py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase md:table-cell">
                                        Estado
                                    </TableHead>
                                    <TableHead className="py-3 text-right text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Total
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentQuotations.length === 0 && (
                                    <TableRow className="hover:bg-transparent">
                                        <TableCell colSpan={5}>
                                            <EmptyState
                                                icon={FileText}
                                                title="Todavía no hay cotizaciones registradas"
                                                description="Crea tu primera propuesta comercial para verla reflejada aquí."
                                                action={
                                                    <Button asChild size="sm">
                                                        <Link
                                                            href={createQuotation()}
                                                        >
                                                            <Plus className="h-4 w-4" />{' '}
                                                            Nueva cotización
                                                        </Link>
                                                    </Button>
                                                }
                                            />
                                        </TableCell>
                                    </TableRow>
                                )}
                                {recentQuotations.map((quotation) => (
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
                                        <TableCell className="whitespace-normal">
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
                                                        {quotation.client.name}
                                                    </p>
                                                </>
                                            ) : (
                                                <Link
                                                    href={show(quotation.id)}
                                                    className="font-medium text-foreground/90 hover:underline"
                                                >
                                                    {quotation.client.name}
                                                </Link>
                                            )}
                                        </TableCell>
                                        <TableCell className="hidden text-xs text-muted-foreground tabular-nums md:table-cell">
                                            {formatDate(quotation.issue_date)}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <QuotationStatusBadge
                                                status={quotation.status}
                                            />
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-foreground tabular-nums">
                                            {formatCurrency(quotation.total)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    color,
    href,
}: {
    icon: LucideIcon;
    label: string;
    value: string | number;
    color: string;
    href: string;
}) {
    return (
        <Link href={href} className="group block">
            <Card className="relative overflow-hidden border-border/80 bg-card p-5 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-border group-hover:shadow-md">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                        {label}
                    </span>
                    <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-xs transition-transform duration-200 group-hover:scale-105`}
                    >
                        <Icon className="h-5 w-5" />
                    </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-2">
                    <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {value}
                    </p>
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                </div>
            </Card>
        </Link>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
