// components/ui/CopyButton.tsx
import { Check, Copy } from "lucide-react";
import { useState } from "react";

import useTranslation from "../../i18n/useTranslation";
import StableLabel from "./StableLabel";

interface Props {
    value: string;

    children?: React.ReactNode;

    /** Nombre accesible; útil cuando el texto se oculta en pantallas pequeñas. */
    label?: string;

    className?: string;
}

/** Copia un texto; si no hay permiso para usar el portapapeles (p. ej. en un panel de OBS), con la selección de la página. */
async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);

        return true;
    } catch {
        const field = document.createElement("textarea");

        field.value = text;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.append(field);
        field.select();

        const copied = document.execCommand("copy");

        field.remove();

        return copied;
    }
}

export default function CopyButton({ value, children, label, className }: Readonly<Props>) {
    const { t } = useTranslation();

    const [copied, setCopied] = useState(false);

    async function copy() {
        if (!(await copyText(value))) return;

        setCopied(true);

        window.setTimeout(() => {
            setCopied(false);
        }, 2000);
    }

    return (
        <button
            type="button"
            className={`copy-button ${className ?? ""}`}
            aria-label={label}
            title={label}
            onClick={() => void copy()}
        >
            {copied ? <Check size={16} /> : <Copy size={16} />}

            <span className="copy-button__label">
                <StableLabel
                    options={[children ?? t("common.copy"), t("common.copied")]}
                    current={copied ? 1 : 0}
                />
            </span>
        </button>
    );
}
