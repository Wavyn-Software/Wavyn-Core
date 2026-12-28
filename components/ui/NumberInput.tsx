// components/ui/NumberInput.tsx

import { ChevronDown, ChevronUp } from "lucide-react";

import useTranslation from "../../i18n/useTranslation";

interface NumberInputProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "onChange" | "min" | "max" | "step" | "disabled" | "placeholder" | "className"
> {
    value?: number | string;
    min?: number | string;
    max?: number | string;
    step?: number | string;
    arrowWidth?: "auto" | "thin";
    disabled?: boolean;
    placeholder?: number | string;
    className?: string;
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function NumberInput({
    value,
    onChange,
    min,
    max,
    step = 1,
    arrowWidth = "auto",
    className,
    onBlur,
    onKeyDown,
    placeholder,
    disabled = false,
    ...inputProps
}: Readonly<NumberInputProps>) {
    const { t } = useTranslation();

    const currentValue = typeof value === "string" ? Number.parseFloat(value) : value;

    const placeholderValue = typeof placeholder === "number" ? String(placeholder) : placeholder;

    const minValue = typeof min === "string" ? Number.parseFloat(min) : min;

    const maxValue = typeof max === "string" ? Number.parseFloat(max) : max;

    const stepValue = typeof step === "string" ? Number.parseFloat(step) : step;

    const clampValue = (newValue: number) => {
        if (minValue !== undefined && newValue < minValue) {
            return minValue;
        }

        if (maxValue !== undefined && newValue > maxValue) {
            return maxValue;
        }

        return newValue;
    };

    /**
     * Crea un ChangeEvent compatible con el onChange
     * del input original.
     */
    const createChangeEvent = (newValue: number) => {
        const clampedValue = clampValue(newValue);

        const input = document.createElement("input");

        input.type = "number";
        input.value = String(clampedValue);

        if (min !== undefined) {
            input.min = String(min);
        }

        if (max !== undefined) {
            input.max = String(max);
        }

        if (step !== undefined) {
            input.step = String(step);
        }

        const event = new Event("change", {
            bubbles: true
        }) as unknown as React.ChangeEvent<HTMLInputElement>;

        Object.defineProperty(event, "target", {
            value: input,
            enumerable: true
        });

        Object.defineProperty(event, "currentTarget", {
            value: input,
            enumerable: true
        });

        onChange(event);
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        onChange(event);
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
        onBlur?.(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event);
    };

    const increment = () => {
        if (Number.isNaN(currentValue) || Number.isNaN(stepValue)) {
            return;
        }

        createChangeEvent(currentValue! + stepValue);
    };

    const decrement = () => {
        if (Number.isNaN(currentValue) || Number.isNaN(stepValue)) {
            return;
        }

        createChangeEvent(currentValue! - stepValue);
    };

    const canIncrement = currentValue && maxValue !== undefined && currentValue >= maxValue;

    const canDecrement = currentValue && minValue !== undefined && currentValue <= minValue;

    return (
        <div className={`panel-number-input ${arrowWidth === "thin" ? "panel-number-input--thin" : ""} ${className ?? ""}`}>
            <input
                type="number"
                value={value}
                onChange={handleChange}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                min={min}
                max={max}
                step={step}
                placeholder={placeholderValue}
                disabled={disabled}
                {...inputProps}
            />

            <div className="panel-number-input__arrows">
                <button
                    type="button"
                    className="panel-number-input__arrow panel-number-input__arrow--up"
                    onClick={increment}
                    disabled={canIncrement || disabled}
                    aria-label={t("numberInput.increase")}
                >
                    <ChevronUp size={13} />
                </button>

                <button
                    type="button"
                    className="panel-number-input__arrow panel-number-input__arrow--down"
                    onClick={decrement}
                    disabled={canDecrement || disabled}
                    aria-label={t("numberInput.decrease")}
                >
                    <ChevronDown size={13} />
                </button>
            </div>
        </div>
    );
}
