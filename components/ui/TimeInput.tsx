// components/ui/TimeInput.tsx

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import useDropdownPosition from "../../hooks/useDropdownPosition";
import useTranslation from "../../i18n/useTranslation";
import { parseDuration, writeTime } from "../../lib/time";

interface Props {
    /** En segundos; `null`, vacío. */
    value: number | null;
    /** Al salir del campo o con Intro; con `live`, también al escribir, y `null` si lo escrito no vale. */
    onChange: (seconds: number | null) => void;
    live?: boolean;
    onEnter?: () => void;
    min?: number;
    max?: number;
    disabled?: boolean;
    label?: string;
}

/** Un límite mayor (30 días) es solo técnico: no se cuenta en el aviso. */
const LONGEST_SHOWN = 30 * 86_400;

/** Un tiempo que se escribe: «30s», «10m30s», «1h». Un número solo son segundos. */
export default function TimeInput({
    value,
    onChange,
    live = false,
    onEnter,
    min = 0,
    max = Number.POSITIVE_INFINITY,
    disabled,
    label
}: Readonly<Props>) {
    const { t } = useTranslation();
    const errorId = useId();

    /** Lo escrito, mientras no se ha guardado. */
    const [draft, setDraft] = useState<string | null>(null);

    const read = (text: string) => {
        const seconds = parseDuration(text);

        return seconds !== null && seconds >= min && seconds <= max ? seconds : null;
    };
    const invalid = Boolean(draft?.trim()) && read(draft ?? "") === null;

    const inputRef = useRef<HTMLInputElement>(null);
    const errorRef = useRef<HTMLElement>(null);
    const errorStyle = useDropdownPosition(invalid, inputRef, errorRef, { fitContent: true });

    function save() {
        if (draft === null) return;

        const seconds = read(draft);

        if (seconds !== null && seconds !== value) onChange(seconds);
        // Lo que no vale se queda a la vista solo si no hay un valor al que volver
        if (!invalid || value !== null) setDraft(null);
    }

    return (
        <span className="time-input">
            <input
                ref={inputRef}
                className="panel-input panel-text"
                type="text"
                aria-label={label ?? t("time.amount")}
                aria-invalid={invalid}
                aria-describedby={invalid ? errorId : undefined}
                title={invalid ? undefined : t("time.example")}
                placeholder="10m30s"
                maxLength={20}
                spellCheck={false}
                autoComplete="off"
                disabled={disabled}
                value={draft ?? (value === null ? "" : writeTime(value))}
                onChange={({ target }) => {
                    setDraft(target.value);
                    if (live) onChange(read(target.value));
                }}
                onBlur={save}
                onKeyDown={event => {
                    if (event.key !== "Enter") return;

                    save();
                    if (!invalid) onEnter?.();
                }}
            />

            {/* Fuera de su sitio: dentro, lo cortaría el contenedor en el que esté */}
            {invalid &&
                errorStyle &&
                createPortal(
                    <small
                        ref={errorRef}
                        style={errorStyle ?? undefined}
                        id={errorId}
                        className="time-input__error"
                        role="alert"
                    >
                        {max <= LONGEST_SHOWN
                            ? t("time.between", { min: writeTime(min), max: writeTime(max) })
                            : t("time.invalid")}
                    </small>,
                    document.body
                )}
        </span>
    );
}
