// components/Panel/Fields.tsx

import { type ReactNode, type RefObject, useState } from "react";

import useTranslation from "../../i18n/useTranslation";
import AlignmentButtons from "./AlignmentButtons";
import ClockInput from "../ui/ClockInput";
import ColorPicker from "../ui/ColorPicker";
import DateInput from "../ui/DateInput";
import NumberInput from "../ui/NumberInput";
import StableLabel from "../ui/StableLabel";
import TimeInput from "../ui/TimeInput";
import ResetButton from "./ResetButton";

import type { HorizontalAlignment } from "../../shared/Alignment";
/**
 * Props comunes de los campos enlazables con `bind()` de useOverlaySettings.
 * Si se indica `defaultValue` se muestra el botón de restablecer.
 */
interface FieldProps<V> {
    label?: string;
    value: V;
    defaultValue?: V;
    onChange: (value: V) => void;
    disabled?: boolean;
}

interface PanelFieldProps {
    label?: ReactNode;
    /** Texto de ayuda bajo la etiqueta. */
    description?: ReactNode;
    /** Botón de restablecer: se oculta si no se indica. */
    reset?: {
        value: unknown;
        defaultValue: unknown;
        onReset: () => void;
        label?: string;
    };
    className?: string;
    children: ReactNode;
    /** Debajo del control, con todo el ancho del campo (p. ej. el volumen dentro de "Sonido"). */
    footer?: ReactNode;
}

/**
 * Etiqueta + control + botón de restablecer opcional.
 */
export function PanelField({ label, description, reset, className, children, footer }: Readonly<PanelFieldProps>) {
    return (
        <div className={`panel-field ${className ?? ""}`}>
            {label && <span className="panel-field__label">{label}</span>}

            {description && <small className="panel-field__description">{description}</small>}

            <div className="panel-field__row">
                <div className="panel-field__control">{children}</div>

                {reset && (
                    <ResetButton
                        value={reset.value}
                        defaultValue={reset.defaultValue}
                        onReset={reset.onReset}
                        label={reset.label}
                    />
                )}
            </div>

            {footer && <div className="panel-field__footer">{footer}</div>}
        </div>
    );
}

function resetFor<V>({ value, defaultValue, onChange }: FieldProps<V>) {
    return defaultValue === undefined ? undefined : { value, defaultValue, onReset: () => onChange(defaultValue) };
}

/**
 * Interruptor con etiqueta.
 */
export function Switch({
    checked,
    onChange,
    label,
    disabled = false
}: Readonly<{ checked: boolean; onChange: (checked: boolean) => void; label?: ReactNode; disabled?: boolean }>) {
    return (
        <label className={`panel-switch ${disabled ? "panel-switch--disabled" : ""}`}>
            <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={event => onChange(event.target.checked)}
            />

            <span className="panel-switch__track" />

            {label && <span className="panel-switch__label">{label}</span>}
        </label>
    );
}

/**
 * Interruptor "Visible / Oculto" usado en las cabeceras de las secciones.
 */
export function VisibilitySwitch({ visible, onChange }: Readonly<{ visible: boolean; onChange: (visible: boolean) => void }>) {
    const { t } = useTranslation();

    return (
        <Switch
            checked={visible}
            onChange={onChange}
            label={
                <StableLabel
                    options={[t("fields.visible"), t("fields.hidden")]}
                    current={visible ? 0 : 1}
                />
            }
        />
    );
}

export function SwitchField(props: Readonly<FieldProps<boolean>>) {
    return (
        <PanelField
            className="panel-field--inline"
            reset={resetFor(props)}
        >
            <Switch
                checked={props.value}
                onChange={props.onChange}
                label={props.label}
                disabled={props.disabled}
            />
        </PanelField>
    );
}

/**
 * Selector de color (paleta propia, ColorPicker) con campo hexadecimal editable.
 */
export function ColorInput({
    value,
    onChange,
    disabled = false
}: Readonly<{ value: string; onChange: (value: string) => void; disabled?: boolean }>) {
    const color = value.toUpperCase();

    return (
        <div className={`panel-input panel-color ${disabled ? "panel-input--disabled" : ""}`}>
            <ColorPicker
                value={color}
                disabled={disabled}
                onChange={onChange}
            />

            <input
                type="text"
                value={color}
                disabled={disabled}
                spellCheck={false}
                onChange={event => onChange(event.target.value.toUpperCase())}
            />
        </div>
    );
}

export function ColorField(props: Readonly<FieldProps<string>>) {
    return (
        <PanelField
            className="panel-field--color"
            label={props.label}
            reset={resetFor(props)}
        >
            <ColorInput
                value={props.value}
                onChange={props.onChange}
                disabled={props.disabled}
            />
        </PanelField>
    );
}

/**
 * Número con unidad y flechas.
 */
export function UnitNumberInput({
    value,
    onChange,
    unit,
    min,
    max,
    step = 1,
    disabled = false
}: Readonly<{
    value: number;
    onChange: (value: number) => void;
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
}>) {
    // Con solo el «-» escrito aún no hay número: se espera al resto, sin borrarlo
    const [incomplete, setIncomplete] = useState(false);

    return (
        <div className={`panel-input panel-number ${disabled ? "panel-input--disabled" : ""}`}>
            <NumberInput
                value={incomplete ? "" : value}
                min={min}
                max={max}
                step={step}
                disabled={disabled}
                onChange={event => {
                    const { badInput } = event.target.validity;

                    setIncomplete(badInput);
                    if (!badInput) onChange(Number(event.target.value));
                }}
                onBlur={() => setIncomplete(false)}
            />

            {unit && <span className="panel-number__unit">{unit}</span>}
        </div>
    );
}

export function NumberField({
    unit,
    min,
    max,
    step,
    ...props
}: Readonly<FieldProps<number> & { unit?: string; min?: number; max?: number; step?: number }>) {
    return (
        <PanelField
            className="panel-field--number"
            label={props.label}
            reset={resetFor(props)}
        >
            <UnitNumberInput
                value={props.value}
                onChange={props.onChange}
                unit={unit}
                min={min}
                max={max}
                step={step}
                disabled={props.disabled}
            />
        </PanelField>
    );
}

/**
 * Slider de 0 a 1 con su porcentaje (opacidad, volumen...), sin etiqueta: para usarlo dentro de otro campo.
 */
export function PercentRange({
    value,
    onChange,
    label
}: Readonly<{ value: number; onChange: (value: number) => void; label?: string }>) {
    return (
        <div className="panel-range">
            <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={value}
                aria-label={label}
                style={{ "--range-progress": `${value * 100}%` } as React.CSSProperties}
                onChange={event => onChange(Number(event.target.value))}
            />

            <UnitNumberInput
                value={Math.round(value * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={percent => onChange(Math.min(100, Math.max(0, percent)) / 100)}
            />
        </div>
    );
}

/**
 * Opacidad (0-1) editable con un slider y un porcentaje.
 */
export function OpacityField(props: Readonly<FieldProps<number>>) {
    const { t } = useTranslation();

    const { value, onChange } = props;

    return (
        <PanelField
            className="panel-field--range"
            label={props.label ?? t("fields.opacity")}
            reset={resetFor(props)}
        >
            <PercentRange
                value={value}
                onChange={onChange}
                label={props.label ?? t("fields.opacity")}
            />
        </PanelField>
    );
}

/** Un tiempo en segundos, que se escribe como «10m30s». */
export function TimeField({
    description,
    min,
    max,
    ...props
}: Readonly<FieldProps<number> & { description?: ReactNode; min?: number; max?: number }>) {
    const { t } = useTranslation();

    return (
        <PanelField
            className="panel-field--time"
            label={props.label}
            description={description === undefined ? t("time.example") : description}
            reset={resetFor(props)}
        >
            <TimeInput
                label={props.label}
                value={props.value}
                min={min}
                max={max}
                disabled={props.disabled}
                onChange={seconds => seconds !== null && props.onChange(seconds)}
            />
        </PanelField>
    );
}

export function TextField({
    type = "text",
    placeholder,
    description,
    inputRef,
    ...props
}: Readonly<
    FieldProps<string> & {
        type?: "text" | "url" | "date" | "time";
        description?: ReactNode;
        placeholder?: string;
        inputRef?: RefObject<HTMLInputElement | null>;
    }
>) {
    const Picker = type === "date" ? DateInput : type === "time" ? ClockInput : null;

    return (
        <PanelField
            className={Picker ? "panel-field--date" : "panel-field--text"}
            label={props.label}
            description={description}
            reset={resetFor(props)}
        >
            {Picker ? (
                <Picker
                    label={props.label}
                    value={props.value}
                    disabled={props.disabled}
                    onChange={props.onChange}
                />
            ) : (
                <input
                    ref={inputRef}
                    className="panel-input panel-text"
                    type={type}
                    value={props.value}
                    placeholder={placeholder}
                    disabled={props.disabled}
                    onChange={event => props.onChange(event.target.value)}
                />
            )}
        </PanelField>
    );
}

type Alignment = HorizontalAlignment;
type VerticalAlignment = "top" | "center" | "bottom";

export function AlignmentField(props: Readonly<FieldProps<Alignment> & { isTextAlign?: boolean }>) {
    const { t } = useTranslation();

    return (
        <PanelField
            className="panel-field--align"
            label={props.label ?? t("fields.alignment")}
            reset={resetFor(props)}
        >
            <AlignmentButtons
                value={props.value}
                isTextAlign={props.isTextAlign}
                onChange={props.onChange}
            />
        </PanelField>
    );
}

export function VerticalAlignmentField(props: Readonly<FieldProps<VerticalAlignment>>) {
    const { t } = useTranslation();

    return (
        <PanelField
            className="panel-field--align"
            label={props.label ?? t("fields.position")}
            reset={resetFor(props)}
        >
            <AlignmentButtons
                axis="vertical"
                value={props.value}
                onChange={props.onChange}
            />
        </PanelField>
    );
}
