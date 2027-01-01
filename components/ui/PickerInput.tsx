// components/ui/PickerInput.tsx

import type { LucideIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import useDropdownPosition from "../../hooks/useDropdownPosition";

interface Props {
    /** Lo que se guarda; vacío, nada elegido. */
    value: string;
    /** Cómo se escribe. */
    write: (value: string) => string;
    /** Lo escrito, como se guarda; null si no vale. */
    read: (text: string) => string | null;
    onChange: (value: string) => void;
    icon: LucideIcon;
    label?: string;
    /** El botón que abre el panel y el propio panel. */
    openLabel: string;
    placeholder: string;
    /** Por qué no vale lo escrito. */
    invalidText: string;
    disabled?: boolean;
    /** El panel para elegirlo, mientras está abierto. */
    children: (close: () => void) => ReactNode;
}

/**
 * Un valor que se puede escribir o elegir en un panel: una fecha (DateInput) o una hora (ClockInput). Sustituye a
 * `<input type="date">` y `<input type="time">`, cuyos paneles son los del navegador. El panel va en `body`: no lo corta el
 * contenedor en el que esté el campo.
 */
export default function PickerInput({
    value,
    write,
    read,
    onChange,
    icon: Icon,
    label,
    openLabel,
    placeholder,
    invalidText,
    disabled = false,
    children
}: Readonly<Props>) {
    const errorId = useId();

    const [open, setOpen] = useState(false);
    /** Lo escrito, mientras no se ha guardado. */
    const [draft, setDraft] = useState<string | null>(null);

    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const errorRef = useRef<HTMLElement>(null);
    /** Abierto con el botón o con el teclado: el foco pasa al panel. Al pulsar en el campo se sigue escribiendo. */
    const takeFocus = useRef(false);

    const panelStyle = useDropdownPosition(open, rootRef, panelRef, { fitContent: true });
    const visible = panelStyle !== null && panelStyle.visibility !== "hidden";

    const invalid = Boolean(draft?.trim()) && read(draft ?? "") === null;
    const errorStyle = useDropdownPosition(invalid && !open, rootRef, errorRef, { fitContent: true });

    // Si se deshabilita mientras está abierto, se cierra.
    if (open && disabled) setOpen(false);

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;

            if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
        };
        const onBlur = () => setOpen(false);

        document.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("blur", onBlur);

        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            window.removeEventListener("blur", onBlur);
        };
    }, [open]);

    // Oculto no puede tener el foco: se espera a que esté colocado.
    useEffect(() => {
        if (visible && takeFocus.current) panelRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
    }, [visible]);

    function show(focus: boolean) {
        takeFocus.current = focus;
        setOpen(true);
    }

    function close() {
        setOpen(false);
        inputRef.current?.focus();
    }

    /** Lo que no vale se descarta al salir, y vuelve lo que había. */
    function save() {
        if (draft === null) return;

        const next = draft.trim() ? read(draft) : "";

        if (next !== null && next !== value) onChange(next);
        setDraft(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape" && open) close();
        else if (event.key === "ArrowDown" && !open) show(true);
        else if (event.key === "ArrowDown" && event.target === inputRef.current) {
            panelRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
        } else if (event.key === "Enter" && event.target === inputRef.current) {
            if (!invalid) {
                save();
                setOpen(false);
            }
            return;
        } else return;

        event.preventDefault();
        event.stopPropagation();
    }

    return (
        <div
            ref={rootRef}
            className="picker-input"
            onKeyDown={handleKeyDown}
        >
            <input
                ref={inputRef}
                className="panel-input panel-text"
                type="text"
                aria-label={label}
                aria-invalid={invalid}
                aria-describedby={invalid ? errorId : undefined}
                placeholder={placeholder}
                maxLength={20}
                spellCheck={false}
                autoComplete="off"
                disabled={disabled}
                value={draft ?? write(value)}
                onChange={event => setDraft(event.target.value)}
                onClick={() => show(false)}
                onBlur={save}
            />

            <button
                type="button"
                className="picker-input__button"
                title={openLabel}
                aria-label={label ? `${label}: ${openLabel}` : openLabel}
                aria-haspopup="dialog"
                aria-expanded={open}
                disabled={disabled}
                onClick={() => (open ? close() : show(true))}
            >
                <Icon size={15} />
            </button>

            {open &&
                panelStyle &&
                createPortal(
                    <div
                        ref={panelRef}
                        className="picker-panel"
                        role="dialog"
                        aria-label={openLabel}
                        style={panelStyle}
                        onKeyDown={event => {
                            if (event.key !== "Escape") return;

                            event.preventDefault();
                            event.stopPropagation();
                            close();
                        }}
                    >
                        {children(close)}
                    </div>,
                    document.body
                )}

            {invalid &&
                errorStyle &&
                createPortal(
                    <small
                        ref={errorRef}
                        id={errorId}
                        className="time-input__error"
                        style={errorStyle}
                        role="alert"
                    >
                        {invalidText}
                    </small>,
                    document.body
                )}
        </div>
    );
}
