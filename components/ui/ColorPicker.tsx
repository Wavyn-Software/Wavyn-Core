// components/ui/ColorPicker.tsx

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HexColorInput, HexColorPicker } from "react-colorful";

import useTranslation from "../../i18n/useTranslation";

interface ColorPickerProps {
    /** Color en hexadecimal (#RRGGBB). */
    value: string;
    onChange: (color: string) => void;
    /** Se llama al cerrar el selector. */
    onClose?: () => void;
    disabled?: boolean;
    /** Nombre del selector (tooltip y lectores de pantalla). */
    label?: string;
    className?: string;
}

const POPOVER_WIDTH = 224;
const POPOVER_HEIGHT = 262;
const GAP = 8;
const MARGIN = 8;

/**
 * Selector de color en hexadecimal (el mismo que la ruleta, con el diseño de Wavyn): un botón con la muestra del color que
 * abre una paleta (saturación + tono) con su campo hex. Sustituye a <input type="color">, cuyo panel depende del navegador
 * (en Chrome, RGB) y en el navegador de OBS abre una ventana del sistema.
 */
export default function ColorPicker({
    value,
    onChange,
    onClose,
    disabled = false,
    label,
    className
}: Readonly<ColorPickerProps>) {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });

    const buttonRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDialogElement>(null);

    // react-colorful devuelve el hex en minúsculas; Wavyn guarda los colores en mayúsculas.
    const change = (color: string) => onChange(color.toUpperCase());

    const close = () => {
        setOpen(false);
        onClose?.();
    };

    // Para los listeners de document: siempre con el onClose más reciente.
    const closeFromEffect = useEffectEvent(close);

    // Debajo del botón (o encima si no cabe), dentro de la ventana.
    useLayoutEffect(() => {
        if (!open) return;

        const place = () => {
            const rect = buttonRef.current?.getBoundingClientRect();

            if (!rect) return;

            const fitsBelow = rect.bottom + GAP + POPOVER_HEIGHT <= window.innerHeight - MARGIN;
            const top = fitsBelow ? rect.bottom + GAP : Math.max(MARGIN, rect.top - GAP - POPOVER_HEIGHT);
            const left = Math.min(
                Math.max(MARGIN, rect.left + rect.width / 2 - POPOVER_WIDTH / 2),
                window.innerWidth - POPOVER_WIDTH - MARGIN
            );

            setPosition({ top, left });
        };

        place();

        window.addEventListener("resize", place);
        window.addEventListener("scroll", place, true);

        return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
        };
    }, [open]);

    // Se cierra al hacer clic fuera o con Escape.
    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            // Si el botón va dentro de un <label>, su clic ya abre y cierra.
            const trigger = buttonRef.current?.closest("label") ?? buttonRef.current;

            if (popoverRef.current?.contains(target) || trigger?.contains(target)) return;

            closeFromEffect();
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;

            closeFromEffect();
            buttonRef.current?.focus();
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    // Deshabilitado con el selector abierto: se cierra.
    useEffect(() => {
        if (disabled && open) closeFromEffect();
    }, [disabled, open]);

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                className={["color-picker-swatch", className].filter(Boolean).join(" ")}
                title={label ?? t("colorPicker.choose")}
                aria-label={label ?? t("colorPicker.choose")}
                aria-expanded={open}
                disabled={disabled}
                onClick={() => (open ? close() : setOpen(true))}
            >
                <span
                    className="color-picker-swatch-color"
                    style={{ background: value }}
                />
            </button>

            {open &&
                createPortal(
                    <dialog
                        open
                        ref={popoverRef}
                        className="color-picker-popover"
                        style={{ top: position.top, left: position.left, width: POPOVER_WIDTH }}
                        aria-label={label ?? t("colorPicker.choose")}
                    >
                        <HexColorPicker
                            color={value}
                            onChange={change}
                        />

                        <div className="color-picker-hex">
                            <span
                                className="color-picker-hex-preview"
                                style={{ background: value }}
                            />

                            <span className="color-picker-hex-prefix">#</span>

                            <HexColorInput
                                className="color-picker-hex-input"
                                color={value}
                                onChange={change}
                                aria-label={t("colorPicker.hex")}
                                spellCheck={false}
                                onKeyDown={event => {
                                    if (event.key === "Enter") close();
                                }}
                            />
                        </div>
                    </dialog>,
                    document.body
                )}
        </>
    );
}
