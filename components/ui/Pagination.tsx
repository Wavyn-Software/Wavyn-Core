// components/ui/Pagination.tsx

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import useTranslation from "../../i18n/useTranslation";
import NumberInput from "./NumberInput";

interface Props {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

function PageButton({
    icon: Icon,
    label,
    disabled,
    onClick
}: Readonly<{ icon: LucideIcon; label: string; disabled: boolean; onClick: () => void }>) {
    return (
        <button
            type="button"
            className="panel-button panel-button--icon"
            title={label}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
        >
            <Icon size={15} />
        </button>
    );
}

/**
 * Navegación entre páginas con número de página editable.
 */
export default function Pagination({ page, totalPages, onChange }: Readonly<Props>) {
    const { t } = useTranslation();

    const [input, setInput] = useState(String(page));

    useEffect(() => {
        setInput(String(page));
    }, [page]);

    function goTo(value: number) {
        if (!Number.isFinite(value)) {
            setInput(String(page));
            return;
        }

        const target = Math.min(totalPages, Math.max(1, Math.floor(value)));

        setInput(String(target));

        if (target !== page) {
            onChange(target);
        }
    }

    return (
        <nav
            className="panel-pagination"
            aria-label={t("pagination.label")}
        >
            <PageButton
                icon={ChevronsLeft}
                label={t("pagination.first")}
                disabled={page <= 1}
                onClick={() => goTo(1)}
            />

            <PageButton
                icon={ChevronLeft}
                label={t("pagination.previous")}
                disabled={page <= 1}
                onClick={() => goTo(page - 1)}
            />

            <div className="panel-pagination__page">
                <div className="panel-input panel-number">
                    <NumberInput
                        min={1}
                        max={totalPages}
                        value={input}
                        aria-label={t("pagination.page")}
                        onChange={event => setInput(event.target.value)}
                        onBlur={() => goTo(Number(input))}
                        onKeyDown={event => {
                            if (event.key === "Enter") {
                                event.currentTarget.blur();
                            }
                        }}
                    />
                </div>

                <span>{t("pagination.of", { total: totalPages })}</span>
            </div>

            <PageButton
                icon={ChevronRight}
                label={t("pagination.next")}
                disabled={page >= totalPages}
                onClick={() => goTo(page + 1)}
            />

            <PageButton
                icon={ChevronsRight}
                label={t("pagination.last")}
                disabled={page >= totalPages}
                onClick={() => goTo(totalPages)}
            />
        </nav>
    );
}
