// components/Panel/ResetButton.tsx

import { RotateCcw } from "lucide-react";

import useTranslation from "../../i18n/useTranslation";

interface ResetButtonProps<T> {
    value: T;
    defaultValue: T;
    onReset: () => void;
    label?: string;
}

function isEqual<T>(value: T, defaultValue: T): boolean {
    if (Object.is(value, defaultValue)) {
        return true;
    }

    if (typeof value !== "object" || value === null || typeof defaultValue !== "object" || defaultValue === null) {
        return false;
    }

    try {
        return JSON.stringify(value) === JSON.stringify(defaultValue);
    } catch {
        return false;
    }
}

export default function ResetButton<T>({ value, defaultValue, onReset, label }: ResetButtonProps<T>) {
    const { t } = useTranslation();

    const disabled = isEqual(value, defaultValue);

    return (
        <button
            type="button"
            className="panel-reset-button"
            onClick={onReset}
            disabled={disabled}
            title={disabled ? t("fields.alreadyDefault") : (label ?? t("common.reset"))}
            aria-label={label ?? t("common.reset")}
        >
            <RotateCcw
                size={14}
                strokeWidth={2}
            />
        </button>
    );
}
