import { router, useForm } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Plus, Trash2, UserPlus } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { ClientDialog } from '@/components/client-dialog';
import InputError from '@/components/input-error';
import SectionListEditor from '@/components/section-list-editor';
import type { SectionDraft } from '@/components/section-list-editor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatCurrency } from '@/lib/currency';
import {
    PAYMENT_TEMPLATE_OPTIONS,
    paymentSchedule,
    sumBreakdowns,
    taxBreakdown,
} from '@/lib/quotation-math';
import type { PaymentTemplate } from '@/lib/quotation-math';
import type { ClientOption, PricingMode, ProductOption } from '@/types/models';

export type StageForm = {
    product_id: string;
    title: string;
    description: string;
    duration: string;
    quantity: string;
    unit_price: string;
};

export type QuotationFormData = {
    client_id: string;
    title: string;
    introduction: string;
    technology: string;
    delivery_time: string;
    issue_date: string;
    valid_until: string;
    tax_rate: string;
    pricing_mode: PricingMode;
    prices_include_tax: boolean;
    global_price: string;
    payment_template: PaymentTemplate | '';
    installments_count: string;
    scope: SectionDraft[];
    conditions: SectionDraft[];
    items: StageForm[];
};

export function emptyStage(position: number): StageForm {
    return {
        product_id: '',
        title: `Etapa ${position}`,
        description: '',
        duration: '',
        quantity: '1',
        unit_price: '0',
    };
}

function FormSection({
    number,
    title,
    description,
    children,
}: {
    number: number;
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-slate-200/80 bg-card p-5 shadow-xs dark:border-slate-800/80">
            <div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-3 dark:border-slate-800/60">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A2540] text-sm font-semibold text-white dark:bg-blue-500">
                    {number}
                </span>
                <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {title}
                    </h3>
                    {description && (
                        <p className="text-xs text-slate-500">{description}</p>
                    )}
                </div>
            </div>
            {children}
        </section>
    );
}

function Field({
    label,
    htmlFor,
    error,
    children,
    className,
}: {
    label: ReactNode;
    htmlFor?: string;
    error?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={`grid gap-2 ${className ?? ''}`}>
            <Label
                htmlFor={htmlFor}
                className="font-semibold text-slate-800 dark:text-slate-200"
            >
                {label}
            </Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

export default function QuotationForm({
    clients,
    products,
    initialData,
    submitUrl,
    method,
    submitLabel,
}: {
    clients: ClientOption[];
    products: ProductOption[];
    initialData: QuotationFormData;
    submitUrl: string;
    method: 'post' | 'put';
    submitLabel: string;
}) {
    const { data, setData, post, put, processing, errors } =
        useForm<QuotationFormData>(initialData);
    const fieldErrors = errors as Record<string, string>;
    const taxRate = parseFloat(data.tax_rate) || 0;
    const isGlobal = data.pricing_mode === 'global';

    function updateStage(index: number, patch: Partial<StageForm>) {
        setData(
            'items',
            data.items.map((item, i) =>
                i === index ? { ...item, ...patch } : item,
            ),
        );
    }

    function moveStage(index: number, direction: -1 | 1) {
        const target = index + direction;

        if (target < 0 || target >= data.items.length) {
            return;
        }

        const items = [...data.items];
        [items[index], items[target]] = [items[target], items[index]];
        setData('items', items);
    }

    function selectProduct(index: number, productId: string) {
        const product = products.find((p) => String(p.id) === productId);

        if (!product) {
            return;
        }

        // El catálogo guarda precios netos: si la cotización es con IVA incluido se convierte.
        const net = parseFloat(product.unit_price) || 0;
        const price = data.prices_include_tax
            ? Math.round(net * (1 + taxRate / 100))
            : net;

        updateStage(index, {
            product_id: productId,
            description: data.items[index].description || product.name,
            unit_price: String(price),
        });
    }

    function submit(e: FormEvent) {
        e.preventDefault();

        if (method === 'post') {
            post(submitUrl);
        } else {
            put(submitUrl);
        }
    }

    const stageAmounts = data.items.map((item) =>
        taxBreakdown(
            isGlobal
                ? 0
                : (parseFloat(item.quantity) || 0) *
                      (parseFloat(item.unit_price) || 0),
            taxRate,
            data.prices_include_tax,
        ),
    );
    const totals = isGlobal
        ? taxBreakdown(
              parseFloat(data.global_price) || 0,
              taxRate,
              data.prices_include_tax,
          )
        : sumBreakdowns(stageAmounts);
    const schedule = paymentSchedule(
        totals.total,
        data.payment_template,
        parseInt(data.installments_count) || null,
    );
    const priceLabel = data.prices_include_tax
        ? 'Precio (IVA incl.)'
        : 'Precio neto';

    return (
        <form
            onSubmit={submit}
            className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"
        >
            <div className="space-y-6">
                <FormSection
                    number={1}
                    title="Datos generales"
                    description="Cliente, título del proyecto y condiciones básicas de la propuesta"
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label
                                    htmlFor="client_id"
                                    className="font-semibold text-slate-800 dark:text-slate-200"
                                >
                                    Cliente{' '}
                                    <span className="text-rose-500">*</span>
                                </Label>
                                <ClientDialog
                                    onSuccess={() =>
                                        router.reload({ only: ['clients'] })
                                    }
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-6 gap-1 px-2 text-xs text-blue-600 dark:text-blue-400"
                                        >
                                            <UserPlus className="h-3.5 w-3.5" />{' '}
                                            Nuevo
                                        </Button>
                                    }
                                />
                            </div>
                            <Select
                                value={data.client_id}
                                onValueChange={(value) =>
                                    setData('client_id', value)
                                }
                            >
                                <SelectTrigger
                                    id="client_id"
                                    className="w-full bg-card"
                                >
                                    <SelectValue placeholder="Selecciona un cliente" />
                                </SelectTrigger>
                                <SelectContent>
                                    {clients.map((client) => (
                                        <SelectItem
                                            key={client.id}
                                            value={String(client.id)}
                                        >
                                            {client.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.client_id} />
                        </div>

                        <Field
                            label="Título del proyecto"
                            htmlFor="title"
                            error={errors.title}
                        >
                            <Input
                                id="title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                placeholder="Ej. Cotización Sistema POS e Inventario"
                            />
                        </Field>

                        <Field
                            label={
                                <>
                                    Fecha de emisión{' '}
                                    <span className="text-rose-500">*</span>
                                </>
                            }
                            htmlFor="issue_date"
                            error={errors.issue_date}
                        >
                            <Input
                                id="issue_date"
                                type="date"
                                value={data.issue_date}
                                onChange={(e) =>
                                    setData('issue_date', e.target.value)
                                }
                                required
                            />
                        </Field>

                        <Field
                            label="Válida hasta"
                            htmlFor="valid_until"
                            error={errors.valid_until}
                        >
                            <Input
                                id="valid_until"
                                type="date"
                                value={data.valid_until}
                                onChange={(e) =>
                                    setData('valid_until', e.target.value)
                                }
                            />
                        </Field>

                        <Field
                            label="Tecnología"
                            htmlFor="technology"
                            error={errors.technology}
                        >
                            <Input
                                id="technology"
                                value={data.technology}
                                onChange={(e) =>
                                    setData('technology', e.target.value)
                                }
                                placeholder="Ej. Laravel + React + MySQL"
                            />
                        </Field>

                        <Field
                            label="Plazo total de ejecución"
                            htmlFor="delivery_time"
                            error={errors.delivery_time}
                        >
                            <Input
                                id="delivery_time"
                                value={data.delivery_time}
                                onChange={(e) =>
                                    setData('delivery_time', e.target.value)
                                }
                                placeholder="Ej. 3 semanas"
                            />
                        </Field>

                        <Field
                            label="Forma de pago"
                            htmlFor="payment_template"
                            error={errors.payment_template}
                        >
                            <Select
                                value={data.payment_template || 'none'}
                                onValueChange={(value) =>
                                    setData(
                                        'payment_template',
                                        value === 'none'
                                            ? ''
                                            : (value as PaymentTemplate),
                                    )
                                }
                            >
                                <SelectTrigger
                                    id="payment_template"
                                    className="w-full bg-card"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        A convenir (sin plan definido)
                                    </SelectItem>
                                    {PAYMENT_TEMPLATE_OPTIONS.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>

                        {data.payment_template === 'installments' && (
                            <Field
                                label="Número de cuotas"
                                htmlFor="installments_count"
                                error={errors.installments_count}
                            >
                                <Input
                                    id="installments_count"
                                    type="number"
                                    min="2"
                                    max="24"
                                    value={data.installments_count}
                                    onChange={(e) =>
                                        setData(
                                            'installments_count',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>
                        )}
                    </div>
                </FormSection>

                <FormSection
                    number={2}
                    title="Introducción"
                    description="Párrafo de presentación al inicio de la propuesta"
                >
                    <Textarea
                        rows={4}
                        value={data.introduction}
                        onChange={(e) =>
                            setData('introduction', e.target.value)
                        }
                        placeholder="Si la dejas vacía se usa: «Estimado equipo de {cliente}, presentamos el detalle técnico y económico de nuestra propuesta para {título}.»"
                        className="leading-relaxed"
                    />
                    <InputError message={errors.introduction} />
                </FormSection>

                <FormSection
                    number={3}
                    title="Detalle del trabajo a realizar"
                    description="Qué incluye el proyecto, punto por punto. Sin precios: sirve para que el cliente entienda el alcance"
                >
                    <SectionListEditor
                        value={data.scope}
                        onChange={(value) => setData('scope', value)}
                        errors={fieldErrors}
                        errorKey="scope"
                        addLabel="Agregar punto del alcance"
                        titlePlaceholder="Ej. Control de inventario y Kardex"
                        descriptionPlaceholder="Describe qué se entrega en este punto..."
                    />
                </FormSection>

                <FormSection
                    number={4}
                    title="Inversión y plazos de ejecución"
                    description="Etapas del proyecto con sus entregables, plazo y valor"
                >
                    <div className="mb-5 flex flex-wrap gap-6">
                        <div className="grid gap-2">
                            <Label className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                Cómo cobrar
                            </Label>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={data.pricing_mode}
                                onValueChange={(value) =>
                                    value &&
                                    setData(
                                        'pricing_mode',
                                        value as PricingMode,
                                    )
                                }
                            >
                                <ToggleGroupItem
                                    value="per_item"
                                    className="px-3 text-xs"
                                >
                                    Precio por etapa
                                </ToggleGroupItem>
                                <ToggleGroupItem
                                    value="global"
                                    className="px-3 text-xs"
                                >
                                    Monto total del proyecto
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </div>
                        <div className="grid gap-2">
                            <Label className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                Los precios ingresados son
                            </Label>
                            <ToggleGroup
                                type="single"
                                variant="outline"
                                value={
                                    data.prices_include_tax ? 'gross' : 'net'
                                }
                                onValueChange={(value) =>
                                    value &&
                                    setData(
                                        'prices_include_tax',
                                        value === 'gross',
                                    )
                                }
                            >
                                <ToggleGroupItem
                                    value="gross"
                                    className="px-3 text-xs"
                                >
                                    Con IVA incluido
                                </ToggleGroupItem>
                                <ToggleGroupItem
                                    value="net"
                                    className="px-3 text-xs"
                                >
                                    Netos (+ IVA)
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </div>
                        <div className="grid w-28 gap-2">
                            <Label
                                htmlFor="tax_rate"
                                className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
                            >
                                IVA (%)
                            </Label>
                            <Input
                                id="tax_rate"
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                value={data.tax_rate}
                                onChange={(e) =>
                                    setData('tax_rate', e.target.value)
                                }
                                required
                            />
                            <InputError message={errors.tax_rate} />
                        </div>
                    </div>

                    {isGlobal && (
                        <div className="mb-5 grid max-w-sm gap-2">
                            <Label
                                htmlFor="global_price"
                                className="font-semibold text-slate-800 dark:text-slate-200"
                            >
                                Monto total del proyecto{' '}
                                {data.prices_include_tax
                                    ? '(IVA incluido)'
                                    : '(neto)'}{' '}
                                <span className="text-rose-500">*</span>
                            </Label>
                            <Input
                                id="global_price"
                                type="number"
                                step="1"
                                min="0"
                                value={data.global_price}
                                onChange={(e) =>
                                    setData('global_price', e.target.value)
                                }
                                placeholder="Ej. 1904000"
                            />
                            <InputError message={errors.global_price} />
                            <p className="text-xs text-slate-500">
                                Las etapas quedan solo con entregables y plazo,
                                sin valor individual.
                            </p>
                        </div>
                    )}

                    <div className="space-y-3">
                        {data.items.map((item, index) => (
                            <div
                                key={index}
                                className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800/80"
                            >
                                <div className="grid gap-3 md:grid-cols-[140px_minmax(0,1fr)_110px]">
                                    <Input
                                        value={item.title}
                                        onChange={(e) =>
                                            updateStage(index, {
                                                title: e.target.value,
                                            })
                                        }
                                        placeholder={`Etapa ${index + 1}`}
                                        className="font-semibold"
                                        aria-label="Nombre de la etapa"
                                    />
                                    <div>
                                        <Textarea
                                            value={item.description}
                                            onChange={(e) =>
                                                updateStage(index, {
                                                    description: e.target.value,
                                                })
                                            }
                                            placeholder="Entregables de esta etapa..."
                                            rows={2}
                                            className="text-sm"
                                            aria-label="Entregables"
                                        />
                                        <InputError
                                            message={
                                                fieldErrors[
                                                    `items.${index}.description`
                                                ]
                                            }
                                        />
                                    </div>
                                    <Input
                                        value={item.duration}
                                        onChange={(e) =>
                                            updateStage(index, {
                                                duration: e.target.value,
                                            })
                                        }
                                        placeholder="Plazo"
                                        aria-label="Plazo de la etapa"
                                    />
                                </div>

                                <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-2">
                                    {!isGlobal && (
                                        <>
                                            <div className="grid min-w-0 flex-1 basis-56 gap-1">
                                                <span className="text-[11px] text-slate-500">
                                                    Desde el catálogo (opcional)
                                                </span>
                                                <Select
                                                    value={item.product_id}
                                                    onValueChange={(value) =>
                                                        selectProduct(
                                                            index,
                                                            value,
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger
                                                        className="h-8 w-full min-w-0 text-xs"
                                                        title={
                                                            products.find(
                                                                (p) =>
                                                                    String(
                                                                        p.id,
                                                                    ) ===
                                                                    item.product_id,
                                                            )?.name
                                                        }
                                                    >
                                                        {/* Nombres largos se recortan con "…" en vez de taparle el campo de al lado */}
                                                        <span className="min-w-0 flex-1 truncate text-left">
                                                            <SelectValue placeholder="Catálogo" />
                                                        </span>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {products.map(
                                                            (product) => (
                                                                <SelectItem
                                                                    key={
                                                                        product.id
                                                                    }
                                                                    value={String(
                                                                        product.id,
                                                                    )}
                                                                >
                                                                    {
                                                                        product.name
                                                                    }
                                                                </SelectItem>
                                                            ),
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="grid w-24 gap-1">
                                                <span className="text-[11px] text-slate-500">
                                                    Cantidad
                                                </span>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    min="0.01"
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        updateStage(index, {
                                                            quantity:
                                                                e.target.value,
                                                        })
                                                    }
                                                    className="h-8 text-sm"
                                                />
                                            </div>
                                            <div className="grid w-36 gap-1">
                                                <span className="text-[11px] text-slate-500">
                                                    {priceLabel}
                                                </span>
                                                <Input
                                                    type="number"
                                                    step="1"
                                                    min="0"
                                                    value={item.unit_price}
                                                    onChange={(e) =>
                                                        updateStage(index, {
                                                            unit_price:
                                                                e.target.value,
                                                        })
                                                    }
                                                    className="h-8 text-sm"
                                                />
                                            </div>
                                            <div className="flex basis-full flex-wrap gap-x-4 gap-y-1 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-500 sm:basis-auto dark:bg-slate-900/50">
                                                <span>
                                                    Neto{' '}
                                                    <strong className="text-slate-800 dark:text-slate-200">
                                                        {formatCurrency(
                                                            stageAmounts[index]
                                                                .net,
                                                        )}
                                                    </strong>
                                                </span>
                                                <span>
                                                    IVA{' '}
                                                    <strong className="text-slate-800 dark:text-slate-200">
                                                        {formatCurrency(
                                                            stageAmounts[index]
                                                                .tax,
                                                        )}
                                                    </strong>
                                                </span>
                                                <span>
                                                    Total{' '}
                                                    <strong className="text-slate-900 dark:text-slate-100">
                                                        {formatCurrency(
                                                            stageAmounts[index]
                                                                .total,
                                                        )}
                                                    </strong>
                                                </span>
                                            </div>
                                        </>
                                    )}
                                    <div className="ml-auto flex gap-1">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            disabled={index === 0}
                                            onClick={() => moveStage(index, -1)}
                                            title="Subir"
                                        >
                                            <ArrowUp className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            disabled={
                                                index === data.items.length - 1
                                            }
                                            onClick={() => moveStage(index, 1)}
                                            title="Bajar"
                                        >
                                            <ArrowDown className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-slate-400 hover:text-rose-600"
                                            disabled={
                                                !isGlobal &&
                                                data.items.length === 1
                                            }
                                            onClick={() =>
                                                setData(
                                                    'items',
                                                    data.items.filter(
                                                        (_, i) => i !== index,
                                                    ),
                                                )
                                            }
                                            title="Eliminar etapa"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            onClick={() =>
                                setData('items', [
                                    ...data.items,
                                    emptyStage(data.items.length + 1),
                                ])
                            }
                        >
                            <Plus className="h-4 w-4" /> Agregar etapa
                        </Button>
                        <InputError message={errors.items} />
                    </div>
                </FormSection>

                <FormSection
                    number={5}
                    title="Condiciones comerciales"
                    description="Se precargan tus condiciones habituales; ajústalas para este proyecto"
                >
                    <SectionListEditor
                        value={data.conditions}
                        onChange={(value) => setData('conditions', value)}
                        errors={fieldErrors}
                        errorKey="conditions"
                        addLabel="Agregar condición"
                        titlePlaceholder="Ej. Garantía técnica"
                        descriptionPlaceholder="Detalle de la condición..."
                    />
                </FormSection>
            </div>

            <aside className="lg:sticky lg:top-4 lg:self-start">
                <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 dark:border-slate-800/80 dark:bg-slate-900/60">
                    <div>
                        <h4 className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                            Resumen
                        </h4>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                <span>Neto</span>
                                <span className="font-medium">
                                    {formatCurrency(totals.net)}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                <span>IVA ({taxRate}%)</span>
                                <span className="font-medium">
                                    {formatCurrency(totals.tax)}
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
                                <span>Total</span>
                                <span className="text-[#0A2540] dark:text-blue-400">
                                    {formatCurrency(totals.total)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {schedule.length > 0 && (
                        <div>
                            <h4 className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                Forma de pago
                            </h4>
                            <ul className="space-y-1 text-sm">
                                {schedule.map((row) => (
                                    <li
                                        key={row.label}
                                        className="flex justify-between text-slate-600 dark:text-slate-400"
                                    >
                                        <span>{row.label}</span>
                                        <span className="font-medium">
                                            {formatCurrency(row.amount)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <Button
                        type="submit"
                        size="lg"
                        disabled={processing}
                        className="w-full shadow-md"
                    >
                        {submitLabel}
                    </Button>
                </div>
            </aside>
        </form>
    );
}
