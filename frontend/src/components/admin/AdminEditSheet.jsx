import { useState } from "react";
import { Save, X } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";

function AdminEditSheet({
    title,
    description,
    initialValues,
    fields,
    onClose,
    onSave,
}) {
    const { theme } = useOutletContext();
    const [values, setValues] = useState(initialValues);
    const [isSaving, setIsSaving] = useState(false);

    function updateValue(key, value) {
        setValues((current) => ({ ...current, [key]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setIsSaving(true);
        try {
            await onSave(values);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <Sheet open onOpenChange={(isOpen) => !isOpen && onClose()}>
            <SheetContent
                side="right"
                showCloseButton={false}
                className="admin-sheet"
                overlayClassName="admin-sheet-overlay"
                data-theme={theme}
            >
                <SheetHeader className="admin-sheet__header">
                    <div>
                        <p className="admin-eyebrow">EDITAR REGISTO</p>
                        <SheetTitle className="admin-sheet__title">
                            {title}
                        </SheetTitle>
                        <SheetDescription className="admin-sheet__description">
                            {description}
                        </SheetDescription>
                    </div>
                    <SheetClose asChild>
                        <button
                            type="button"
                            className="admin-icon-button"
                            aria-label="Fechar edição"
                        >
                            <X size={19} aria-hidden="true" />
                        </button>
                    </SheetClose>
                </SheetHeader>
                <form className="admin-sheet__form" onSubmit={handleSubmit}>
                    {fields.map((field) =>
                        field.type === "checkboxes" ? (
                            <fieldset
                                className="admin-field admin-checkbox-field"
                                key={field.name}
                            >
                                <legend>{field.label}</legend>
                                <div className="admin-checkbox-group">
                                    {field.options.map((option) => (
                                        <label key={option.value}>
                                            <input
                                                type="checkbox"
                                                checked={(
                                                    values[field.name] ?? []
                                                ).includes(option.value)}
                                                onChange={(event) => {
                                                    const current =
                                                        values[field.name] ?? [];
                                                    updateValue(
                                                        field.name,
                                                        event.target.checked
                                                            ? [
                                                                  ...current,
                                                                  option.value,
                                                              ]
                                                            : current.filter(
                                                                  (value) =>
                                                                      value !==
                                                                      option.value,
                                                              ),
                                                    );
                                                }}
                                            />
                                            <span>{option.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        ) : (
                            <label className="admin-field" key={field.name}>
                                <span>{field.label}</span>
                                {field.type === "select" ? (
                                    <select
                                        value={values[field.name] ?? ""}
                                        onChange={(event) =>
                                            updateValue(
                                                field.name,
                                                event.target.value,
                                            )
                                        }
                                        required={field.required !== false}
                                    >
                                        {field.options.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                ) : field.type === "textarea" ? (
                                    <textarea
                                        rows={field.rows ?? 3}
                                        value={values[field.name] ?? ""}
                                        onChange={(event) =>
                                            updateValue(
                                                field.name,
                                                event.target.value,
                                            )
                                        }
                                        required={field.required !== false}
                                    />
                                ) : (
                                    <input
                                        type={field.type ?? "text"}
                                        step={field.step}
                                        min={field.min}
                                        value={values[field.name] ?? ""}
                                        onChange={(event) =>
                                            updateValue(
                                                field.name,
                                                event.target.value,
                                            )
                                        }
                                        required={field.required !== false}
                                    />
                                )}
                            </label>
                        ),
                    )}
                    <SheetFooter className="admin-sheet__actions">
                        <button
                            type="button"
                            className="admin-button admin-button--secondary"
                            onClick={onClose}
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="admin-button admin-button--primary"
                            disabled={isSaving}
                        >
                            <Save size={16} aria-hidden="true" />
                            {isSaving ? "A guardar…" : "Guardar"}
                        </button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}

export default AdminEditSheet;
