import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    CalendarClock,
    Clock,
    FileCheck2,
    FileSignature,
    FileText,
    Landmark,
    Package,
    Percent,
    Plus,
    Receipt,
    Target,
    TrendingDown,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import Heading from '@/components/heading';
import { QuotationStatusBadge } from '@/components/quotation-status-badge';
import { Badge } from '@/components/ui/badge';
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
import { index as clientesIndex } from '@/routes/clientes';
import { index as contratosIndex } from '@/routes/contratos';
import {
    create as createQuotation,
    index as cotizacionesIndex,
    show,
} from '@/routes/cotizaciones';
import { index as ivaIndex } from '@/routes/iva';
import { index as pagosIndex } from '@/routes/pagos';
import { index as productosIndex } from '@/routes/productos';
import type { Quotation } from '@/types/models';

type Stats = {
    pending: number;
    approvedThisMonth: number;
    contractsTotal: number;
    approvedTotalValue: number;
};

type NextF29 = {
    due_date: string;
    days_left: number;
    count: number;
    total: number;
    net: number;
    tax: number;
    periods: {
        label: string;
        postponed_months: number;
        count: number;
        tax: number;
    }[];
    period_year: number;
    period_month: number;
} | null;

type Kpis = {
    collectedThisMonth: number;
    collectedLastMonth: number;
    receivable: number;
    receivableCount: number;
    overdueAmount: number;
    overdueCount: number;
    sentValue: number;
    nextF29: NextF29;
    overdueF29Count: number;
    conversionRate: number;
    averageTicket: number;
    approvedCount: number;
    totalQuotations: number;
    monthlyRevenue: { label: string; collected: number; approved: number }[];
    statusBreakdown: { status: string; label: string; count: number }[];
};

export default function Dashboard({
    stats,
    kpis,
    recentQuotations,
}: {
    stats: Stats;
    kpis?: Kpis;
    recentQuotations: Quotation[];
}) {
    const collectedDiff =
        kpis && kpis.collectedLastMonth > 0
            ? Math.round(
                  ((kpis.collectedThisMonth - kpis.collectedLastMonth) /
                      kpis.collectedLastMonth) *
                      100,
              )
            : null;

    const hasAlerts = Boolean(
        kpis && (kpis.overdueCount > 0 || kpis.overdueF29Count > 0),
    );

    return (
        <>
            <Head title="Dashboard" />
            <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Heading
                        title="Panel de Control"
                        description="Resumen comercial, financiero y tributario de Proscom."
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" className="gap-2">
                            <Link href={pagosIndex()}>
                                <Receipt className="h-4 w-4" /> Pagos
                            </Link>
                        </Button>
                        <Button asChild className="gap-2 shadow-xs">
                            <Link href={createQuotation()}>
                                <Plus className="h-4 w-4" /> Nueva cotización
                            </Link>
                        </Button>
                    </div>
                </div>

                {hasAlerts && kpis && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                        <div className="flex items-center gap-2.5">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>
                                {kpis.overdueCount > 0 && (
                                    <>
                                        Tienes{' '}
                                        <strong>
                                            {kpis.overdueCount}{' '}
                                            {kpis.overdueCount === 1
                                                ? 'cuota vencida'
                                                : 'cuotas vencidas'}
                                        </strong>{' '}
                                        por{' '}
                                        <strong className="tabular-nums">
                                            {formatCurrency(kpis.overdueAmount)}
                                        </strong>
                                        .{' '}
                                    </>
                                )}
                                {kpis.overdueF29Count > 0 && (
                                    <>
                                        Hay{' '}
                                        <strong>
                                            {kpis.overdueF29Count} F29
                                        </strong>{' '}
                                        con vencimiento pasado sin pago
                                        registrado.
                                    </>
                                )}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {kpis.overdueCount > 0 && (
                                <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-7 border-amber-300 bg-white/80 text-xs text-amber-900 hover:bg-white dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                                >
                                    <Link
                                        href={`${pagosIndex().url}?status=overdue`}
                                    >
                                        Ver vencidos
                                    </Link>
                                </Button>
                            )}
                            {kpis.overdueF29Count > 0 && (
                                <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-7 border-amber-300 bg-white/80 text-xs text-amber-900 hover:bg-white dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                                >
                                    <Link href={ivaIndex()}>Revisar IVA</Link>
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Fila 1: Indicadores comerciales */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={Clock}
                        label="Cotizaciones enviadas"
                        value={stats.pending}
                        hint={
                            kpis && kpis.sentValue > 0
                                ? `${formatCurrency(kpis.sentValue)} en espera`
                                : 'Pendientes de respuesta'
                        }
                        color="from-amber-500 to-amber-600"
                        href={`${cotizacionesIndex().url}?status=sent`}
                    />
                    <StatCard
                        icon={FileCheck2}
                        label="Aprobadas este mes"
                        value={stats.approvedThisMonth}
                        hint="Propuestas cerradas"
                        color="from-emerald-500 to-teal-600"
                        href={`${cotizacionesIndex().url}?status=approved`}
                    />
                    <StatCard
                        icon={FileSignature}
                        label="Contratos generados"
                        value={stats.contractsTotal}
                        hint="Histórico total"
                        color="from-[#0A2540] to-slate-800"
                        href={contratosIndex().url}
                    />
                    <StatCard
                        icon={Wallet}
                        label="Valor total aprobado"
                        value={formatCurrency(stats.approvedTotalValue)}
                        hint="Acumulado histórico"
                        color="from-blue-600 to-indigo-700"
                        href={pagosIndex().url}
                    />
                </div>

                {/* Fila 2: KPIs financieros, conversión y F29 */}
                {kpis && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            <Link
                                href={`${pagosIndex().url}?status=paid`}
                                className="group block"
                            >
                                <Card className="h-full border-border/80 bg-card p-5 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-muted-foreground">
                                            Cobrado este mes
                                        </span>
                                        {collectedDiff !== null && (
                                            <Badge
                                                variant="outline"
                                                className={
                                                    collectedDiff >= 0
                                                        ? 'gap-1 rounded-full border-emerald-200 bg-emerald-50 text-[11px] text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300'
                                                        : 'gap-1 rounded-full border-rose-200 bg-rose-50 text-[11px] text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/70 dark:text-rose-300'
                                                }
                                            >
                                                {collectedDiff >= 0 ? (
                                                    <TrendingUp className="h-3 w-3" />
                                                ) : (
                                                    <TrendingDown className="h-3 w-3" />
                                                )}
                                                {collectedDiff >= 0 ? '+' : ''}
                                                {collectedDiff}%
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                                        {formatCurrency(
                                            kpis.collectedThisMonth,
                                        )}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                        Mes ant.:{' '}
                                        {formatCurrency(
                                            kpis.collectedLastMonth,
                                        )}
                                    </p>
                                </Card>
                            </Link>

                            <Link
                                href={`${pagosIndex().url}?status=pending`}
                                className="group block"
                            >
                                <Card className="h-full border-border/80 bg-card p-5 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-muted-foreground">
                                            Saldo por cobrar
                                        </span>
                                        <Badge
                                            variant="secondary"
                                            className="rounded-full text-[11px] tabular-nums"
                                        >
                                            {kpis.receivableCount}{' '}
                                            {kpis.receivableCount === 1
                                                ? 'cuota'
                                                : 'cuotas'}
                                        </Badge>
                                    </div>
                                    <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                                        {formatCurrency(kpis.receivable)}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                        {kpis.overdueCount > 0 ? (
                                            <span className="font-medium text-rose-600 dark:text-rose-400">
                                                {kpis.overdueCount} vencidas (
                                                {formatCurrency(
                                                    kpis.overdueAmount,
                                                )}
                                                )
                                            </span>
                                        ) : (
                                            'Sin cuotas vencidas'
                                        )}
                                    </p>
                                </Card>
                            </Link>

                            <Card className="border-border/80 bg-card p-5 shadow-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        Tasa de conversión
                                    </span>
                                    <Percent className="h-4 w-4 text-primary" />
                                </div>
                                <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                                    {kpis.conversionRate}%
                                </p>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary transition-all"
                                        style={{
                                            width: `${Math.min(100, kpis.conversionRate)}%`,
                                        }}
                                    />
                                </div>
                                <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                                    {kpis.approvedCount} de{' '}
                                    {kpis.totalQuotations} aprobadas
                                </p>
                            </Card>

                            <Card className="border-border/80 bg-card p-5 shadow-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        Ticket promedio
                                    </span>
                                    <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                </div>
                                <p className="mt-3 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                                    {formatCurrency(kpis.averageTicket)}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Promedio por cotización aprobada
                                </p>
                            </Card>

                            <Link
                                href={ivaIndex()}
                                className="group block sm:col-span-2 lg:col-span-1"
                            >
                                <Card className="h-full border-border/80 bg-card p-5 shadow-xs transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-muted-foreground">
                                            Próximo F29 (IVA)
                                        </span>
                                        {kpis.nextF29 && (
                                            <Badge
                                                variant="outline"
                                                className="gap-1 rounded-full text-[11px] tabular-nums"
                                            >
                                                <CalendarClock className="h-3 w-3" />
                                                {kpis.nextF29.days_left === 0
                                                    ? 'Hoy'
                                                    : `${kpis.nextF29.days_left}d`}
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="mt-3 text-2xl font-bold tracking-tight text-amber-600 tabular-nums dark:text-amber-400">
                                        {kpis.nextF29
                                            ? formatCurrency(kpis.nextF29.tax)
                                            : 'Al día'}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                        {kpis.nextF29
                                            ? `Vence ${formatDate(kpis.nextF29.due_date)}`
                                            : 'Sin F29 pendientes'}
                                    </p>
                                </Card>
                            </Link>
                        </div>

                        {/* Fila 3: Gráficos de KPIs (Evolución 6 meses + Embudo por estado) */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                            <MonthlyRevenueChart data={kpis.monthlyRevenue} />
                            <StatusBreakdownCard
                                items={kpis.statusBreakdown}
                                total={kpis.totalQuotations}
                            />
                        </div>
                    </>
                )}

                {/* Fila 3: Cotizaciones Recientes + Accesos Rápidos */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Card className="min-w-0 overflow-hidden border-border/80 py-0 shadow-xs xl:col-span-2">
                        <CardHeader className="border-b border-border/60 bg-muted/35 px-6 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <CardTitle className="text-base font-semibold text-foreground">
                                        Cotizaciones Recientes
                                    </CardTitle>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Últimas propuestas emitidas en la
                                        plataforma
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
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                        >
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
                                            <TableCell className="hidden text-xs text-muted-foreground tabular-nums md:table-cell">
                                                {formatDate(
                                                    quotation.issue_date,
                                                )}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                <QuotationStatusBadge
                                                    status={quotation.status}
                                                />
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-foreground tabular-nums">
                                                {formatCurrency(
                                                    quotation.total,
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <Card className="border-border/80 py-0 shadow-xs">
                        <CardHeader className="border-b border-border/60 bg-muted/35 px-6 py-4">
                            <CardTitle className="text-base font-semibold text-foreground">
                                Accesos Rápidos
                            </CardTitle>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Operaciones frecuentes del sistema
                            </p>
                        </CardHeader>
                        <CardContent className="grid gap-2.5 p-4">
                            <QuickActionLink
                                href={createQuotation().url}
                                icon={FileText}
                                title="Crear cotización"
                                description="Prepara una nueva propuesta comercial"
                            />
                            <QuickActionLink
                                href={pagosIndex().url}
                                icon={Receipt}
                                title="Control de pagos"
                                description="Registra abonos, cuotas y facturas"
                            />
                            <QuickActionLink
                                href={ivaIndex().url}
                                icon={Landmark}
                                title="Resumen IVA y F29"
                                description="Revisa neto mensual y vencimientos"
                            />
                            <QuickActionLink
                                href={clientesIndex().url}
                                icon={Users}
                                title="Cartera de clientes"
                                description="Administra empresas y contactos"
                            />
                            <QuickActionLink
                                href={productosIndex().url}
                                icon={Package}
                                title="Catálogo de productos"
                                description="Servicios e ítems predefinidos"
                            />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    hint,
    color,
    href,
}: {
    icon: LucideIcon;
    label: string;
    value: string | number;
    hint?: string;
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
                <div className="mt-3 flex items-baseline justify-between gap-2">
                    <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {value}
                    </p>
                    <ArrowRight className="h-3.5 w-3.5 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                </div>
                {hint && (
                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {hint}
                    </p>
                )}
            </Card>
        </Link>
    );
}

function QuickActionLink({
    href,
    icon: Icon,
    title,
    description,
}: {
    href: string;
    icon: LucideIcon;
    title: string;
    description: string;
}) {
    return (
        <Link
            href={href}
            className="group flex items-center gap-3 rounded-xl border border-border/60 bg-background/60 p-3 transition-all hover:border-border hover:bg-muted/50"
        >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{title}</p>
                <p className="truncate text-xs text-muted-foreground">
                    {description}
                </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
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

function MonthlyRevenueChart({
    data,
}: {
    data: { label: string; collected: number; approved: number }[];
}) {
    const maxVal = Math.max(
        1,
        ...data.flatMap((d) => [d.collected, d.approved]),
    );

    return (
        <Card className="border-border/80 py-0 shadow-xs lg:col-span-2">
            <CardHeader className="border-b border-border/60 bg-muted/35 px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-primary" />
                        <div>
                            <CardTitle className="text-base font-semibold text-foreground">
                                Evolución últimos 6 meses
                            </CardTitle>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Monto aprobado en cotizaciones vs. pagos
                                cobrados
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-xs bg-primary/80" />
                            Aprobado
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                            Cobrado
                        </span>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <div className="grid h-44 grid-cols-6 items-end gap-3 sm:gap-5">
                    {data.map((month) => {
                        const approvedPct = Math.round(
                            (month.approved / maxVal) * 100,
                        );
                        const collectedPct = Math.round(
                            (month.collected / maxVal) * 100,
                        );

                        return (
                            <div
                                key={month.label}
                                className="group flex h-full flex-col items-center justify-end gap-2"
                                title={`${month.label}: Aprobado ${formatCurrency(month.approved)} · Cobrado ${formatCurrency(month.collected)}`}
                            >
                                <div className="flex h-full w-full items-end justify-center gap-1.5">
                                    <div
                                        className="w-full max-w-5 rounded-t-md bg-primary/75 transition-all group-hover:bg-primary"
                                        style={{
                                            height: `${month.approved > 0 ? Math.max(8, approvedPct) : 3}%`,
                                        }}
                                    />
                                    <div
                                        className="w-full max-w-5 rounded-t-md bg-emerald-500/85 transition-all group-hover:bg-emerald-500"
                                        style={{
                                            height: `${month.collected > 0 ? Math.max(8, collectedPct) : 3}%`,
                                        }}
                                    />
                                </div>
                                <span className="text-xs font-medium text-muted-foreground">
                                    {month.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}

const STATUS_BAR_COLORS: Record<string, string> = {
    approved: 'bg-emerald-500',
    sent: 'bg-sky-500',
    draft: 'bg-slate-400',
    expired: 'bg-amber-500',
    rejected: 'bg-rose-500',
};

function StatusBreakdownCard({
    items,
    total,
}: {
    items: { status: string; label: string; count: number }[];
    total: number;
}) {
    const safeTotal = Math.max(1, total);

    return (
        <Card className="border-border/80 py-0 shadow-xs">
            <CardHeader className="border-b border-border/60 bg-muted/35 px-6 py-4">
                <CardTitle className="text-base font-semibold text-foreground">
                    Estado de Cotizaciones
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                    Distribución actual de {total} propuestas
                </p>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                    {items.map((item) => {
                        if (item.count === 0) {
                            return null;
                        }

                        return (
                            <div
                                key={item.status}
                                className={
                                    STATUS_BAR_COLORS[item.status] ??
                                    'bg-slate-400'
                                }
                                style={{
                                    width: `${(item.count / safeTotal) * 100}%`,
                                }}
                                title={`${item.label}: ${item.count}`}
                            />
                        );
                    })}
                </div>

                <div className="space-y-2">
                    {items.map((item) => (
                        <Link
                            key={item.status}
                            href={`${cotizacionesIndex().url}?status=${item.status}`}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-muted/60"
                        >
                            <span className="flex items-center gap-2 font-medium text-foreground">
                                <span
                                    className={`h-2.5 w-2.5 rounded-full ${STATUS_BAR_COLORS[item.status] ?? 'bg-slate-400'}`}
                                />
                                {item.label}
                            </span>
                            <span className="font-semibold text-muted-foreground tabular-nums">
                                {item.count}
                            </span>
                        </Link>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
