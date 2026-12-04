import { Head } from '@inertiajs/react';
import Heading from '@/components/heading';
import QuotationForm, { emptyStage } from '@/components/quotation-form';
import { toSectionDrafts } from '@/components/section-list-editor';
import { index, store } from '@/routes/cotizaciones';
import type { BreadcrumbItem } from '@/types';
import type {
    ClientOption,
    ProductOption,
    QuotationSection,
} from '@/types/models';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Cotizaciones', href: index() },
    { title: 'Nueva cotización', href: '#' },
];

export default function QuotationCreate({
    clients,
    products,
    defaultConditions,
    defaultDates,
}: {
    clients: ClientOption[];
    products: ProductOption[];
    defaultConditions: QuotationSection[];
    defaultDates: { issue_date: string; valid_until: string };
}) {
    return (
        <>
            <Head title="Nueva cotización" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6 lg:p-8">
                <Heading
                    title="Nueva Cotización"
                    description="Arma una propuesta comercial detallada: alcance, etapas, inversión y condiciones"
                />

                <QuotationForm
                    clients={clients}
                    products={products}
                    submitUrl={store().url}
                    method="post"
                    submitLabel="Guardar cotización"
                    initialData={{
                        client_id: '',
                        title: '',
                        introduction: '',
                        technology: '',
                        delivery_time: '',
                        issue_date: defaultDates.issue_date,
                        valid_until: defaultDates.valid_until,
                        tax_rate: '19',
                        pricing_mode: 'per_item',
                        prices_include_tax: true,
                        global_price: '',
                        payment_template: '50_50',
                        installments_count: '3',
                        scope: [],
                        conditions: toSectionDrafts(defaultConditions),
                        items: [emptyStage(1)],
                    }}
                />
            </div>
        </>
    );
}

QuotationCreate.layout = { breadcrumbs };
