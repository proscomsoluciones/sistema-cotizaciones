import { Head } from '@inertiajs/react';
import Heading from '@/components/heading';
import QuotationForm from '@/components/quotation-form';
import { toSectionDrafts } from '@/components/section-list-editor';
import { index, update } from '@/routes/cotizaciones';
import type { BreadcrumbItem } from '@/types';
import type { ClientOption, ProductOption, Quotation } from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Cotizaciones', href: index() },
    { title: 'Editar cotización', href: '#' },
];

export default function QuotationEdit({
    quotation,
    clients,
    products,
}: {
    quotation: Quotation;
    clients: ClientOption[];
    products: ProductOption[];
}) {
    return (
        <>
            <Head title={`Editar ${quotation.folio}`} />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6 lg:p-8">
                <Heading
                    title={`Editar ${quotation.folio}`}
                    description={quotation.client?.name ?? ''}
                />

                <QuotationForm
                    clients={clients}
                    products={products}
                    submitUrl={update(quotation.id).url}
                    method="put"
                    submitLabel="Guardar cambios"
                    initialData={{
                        client_id: String(quotation.client_id),
                        title: quotation.title ?? '',
                        introduction: quotation.introduction ?? '',
                        technology: quotation.technology ?? '',
                        delivery_time: quotation.delivery_time ?? '',
                        issue_date: quotation.issue_date,
                        valid_until: quotation.valid_until ?? '',
                        tax_rate: String(parseFloat(quotation.tax_rate)),
                        pricing_mode: quotation.pricing_mode,
                        prices_include_tax: quotation.prices_include_tax,
                        global_price: quotation.global_price ?? '',
                        payment_template: quotation.payment_template ?? '',
                        installments_count: String(
                            quotation.installments_count ?? 3,
                        ),
                        scope: toSectionDrafts(quotation.scope),
                        conditions: toSectionDrafts(quotation.conditions),
                        items: quotation.items.map((item, i) => ({
                            product_id: item.product_id
                                ? String(item.product_id)
                                : '',
                            title: item.title ?? `Etapa ${i + 1}`,
                            description: item.description,
                            duration: item.duration ?? '',
                            // "12.00" → "12" y "60000.00" → "60000" (sin decimales de más)
                            quantity: String(parseFloat(item.quantity)),
                            unit_price: String(parseFloat(item.unit_price)),
                        })),
                    }}
                />
            </div>
        </>
    );
}

QuotationEdit.layout = { breadcrumbs };
