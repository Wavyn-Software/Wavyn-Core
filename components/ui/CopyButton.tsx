// components/ui/CopyButton.tsx
import { Check, Copy } from "lucide-react";
import { useState } from "react";

import useTranslation from "../../i18n/useTranslation";

interface Props {
    value: string;

    children?: React.ReactNode;

    /** Nombre accesible; útil cuando el texto se oculta en pantallas pequeñas. */
    label?: string;

    className?: string;
}

export default function CopyButton({ value, children, label, className }: Readonly<Props>) {
    const { t } = useTranslation();

    const [copied, setCopied] = useState(false);

    async function copy() {
        await navigator.clipboard.writeText(value);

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

            <span className="copy-button__label">{copied ? t("common.copied") : (children ?? t("common.copy"))}</span>
        </button>
    );
}
