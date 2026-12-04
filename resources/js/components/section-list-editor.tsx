import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { QuotationSection } from '@/types/models';

export type SectionDraft = { title: string; description: string };

export function toSectionDrafts(
    sections: QuotationSection[] | null | undefined,
): SectionDraft[] {
    return (sections ?? []).map((section) => ({
        title: section.title,
        description: section.description ?? '',
    }));
}

/**
 * Lista editable de puntos "título + descripción" (alcance del trabajo, condiciones comerciales).
 */
export default function SectionListEditor({
    value,
    onChange,
    errors,
    errorKey,
    addLabel,
    titlePlaceholder,
    descriptionPlaceholder,
}: {
    value: SectionDraft[];
    onChange: (value: SectionDraft[]) => void;
    errors: Record<string, string>;
    errorKey: string;
    addLabel: string;
    titlePlaceholder: string;
    descriptionPlaceholder: string;
}) {
    function update(index: number, patch: Partial<SectionDraft>) {
        onChange(
            value.map((entry, i) =>
                i === index ? { ...entry, ...patch } : entry,
            ),
        );
    }

    function move(index: number, direction: -1 | 1) {
        const target = index + direction;

        if (target < 0 || target >= value.length) {
            return;
        }

        const next = [...value];
        [next[index], next[target]] = [next[target], next[index]];
        onChange(next);
    }

    return (
        <div className="space-y-3">
            {value.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500 dark:border-slate-800">
                    Aún no hay puntos agregados.
                </p>
            )}

            {value.map((entry, index) => (
                <div
                    key={index}
                    className="flex gap-3 rounded-xl border border-slate-200/80 bg-card p-3 dark:border-slate-800/80"
                >
                    <span className="mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {index + 1}
                    </span>
                    <div className="flex-1 space-y-2">
                        <Input
                            value={entry.title}
                            onChange={(e) =>
                                update(index, { title: e.target.value })
                            }
                            placeholder={titlePlaceholder}
                            className="font-medium"
                        />
                        <InputError
                            message={errors[`${errorKey}.${index}.title`]}
                        />
                        <Textarea
                            value={entry.description}
                            onChange={(e) =>
                                update(index, { description: e.target.value })
                            }
                            placeholder={descriptionPlaceholder}
                            rows={2}
                            className="text-sm leading-relaxed"
                        />
                        <InputError
                            message={errors[`${errorKey}.${index}.description`]}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={index === 0}
                            onClick={() => move(index, -1)}
                            title="Subir"
                        >
                            <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={index === value.length - 1}
                            onClick={() => move(index, 1)}
                            title="Bajar"
                        >
                            <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-400 hover:text-rose-600"
                            onClick={() =>
                                onChange(value.filter((_, i) => i !== index))
                            }
                            title="Eliminar"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            ))}

            <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() =>
                    onChange([...value, { title: '', description: '' }])
                }
            >
                <Plus className="h-4 w-4" /> {addLabel}
            </Button>
        </div>
    );
}
