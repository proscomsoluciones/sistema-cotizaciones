// Replica los cálculos de App\Models\Quotation::taxBreakdown y App\Services\PaymentPlanBuilder
// para mostrar montos en vivo en el formulario. El backend vuelve a calcular al guardar.

export type PaymentTemplate = '50_50' | '25_75' | 'installments';

export type TaxBreakdown = { net: number; tax: number; total: number };

export type PaymentRow = { label: string; amount: number };

export type PaymentBreakdownRow = TaxBreakdown & {
    number: number;
    label: string;
};

export function taxBreakdown(
    amount: number,
    taxRate: number,
    includesTax: boolean,
): TaxBreakdown {
    const rate = taxRate / 100;

    if (includesTax) {
        const total = Math.round(amount);
        const net = Math.round(total / (1 + rate));

        return { net, tax: total - net, total };
    }

    const net = Math.round(amount);
    const tax = Math.round(net * rate);

    return { net, tax, total: net + tax };
}

export function sumBreakdowns(rows: TaxBreakdown[]): TaxBreakdown {
    return rows.reduce(
        (acc, row) => ({
            net: acc.net + row.net,
            tax: acc.tax + row.tax,
            total: acc.total + row.total,
        }),
        { net: 0, tax: 0, total: 0 },
    );
}

function splitByPercentages(
    total: number,
    percentages: number[],
    labels: string[],
): PaymentRow[] {
    let allocated = 0;

    return percentages.map((percentage, index) => {
        const isLast = index === percentages.length - 1;
        const amount = isLast
            ? Math.round(total - allocated)
            : Math.round((total * percentage) / 100);
        allocated += amount;

        return { label: labels[index], amount };
    });
}

export function paymentSchedule(
    total: number,
    template: PaymentTemplate | null | '',
    count?: number | null,
): PaymentRow[] {
    if (template === '50_50') {
        return splitByPercentages(
            total,
            [50, 50],
            ['Anticipo (50%)', 'Pago final (50%)'],
        );
    }

    if (template === '25_75') {
        return splitByPercentages(
            total,
            [25, 75],
            ['Anticipo (25%)', 'Pago final (75%)'],
        );
    }

    if (template === 'installments') {
        const installments = Math.max(2, count ?? 2);
        const base = Math.floor(total / installments); // CLP: pesos enteros
        let allocated = 0;

        return Array.from({ length: installments }, (_, i) => {
            const isLast = i === installments - 1;
            const amount = isLast ? Math.round(total - allocated) : base;
            allocated += amount;

            return { label: `Cuota ${i + 1}/${installments}`, amount };
        });
    }

    return [];
}

export const PAYMENT_TEMPLATE_OPTIONS: {
    value: PaymentTemplate;
    label: string;
}[] = [
    { value: '50_50', label: '50% inicio / 50% contra entrega' },
    { value: '25_75', label: '25% inicio / 75% contra entrega' },
    { value: 'installments', label: 'Cuotas iguales' },
];

/**
 * Neto e IVA de cada cuota (igual a Quotation::paymentScheduleBreakdown en el backend):
 * cada cuota se separa en proporción al total y la última absorbe el redondeo.
 */
export function paymentScheduleBreakdown(
    schedule: PaymentRow[],
    subtotal: number,
    total: number,
): PaymentBreakdownRow[] {
    let allocatedNet = 0;

    return schedule.map((row, index) => {
        const isLast = index === schedule.length - 1;
        const net =
            isLast || total <= 0
                ? Math.round(subtotal - allocatedNet)
                : Math.round((subtotal * row.amount) / total);
        allocatedNet += net;

        return {
            number: index + 1,
            label: row.label,
            net,
            tax: Math.round(row.amount - net),
            total: row.amount,
        };
    });
}
