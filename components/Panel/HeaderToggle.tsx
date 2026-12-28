// components/Panel/HeaderToggle.tsx

import { Eye, EyeOff, type LucideIcon } from "lucide-react";

import useTranslation from "../../i18n/useTranslation";

interface Props {
    active: boolean;
    onToggle: () => void;
    activeLabel?: string;
    inactiveLabel?: string;
    activeIcon?: LucideIcon;
    inactiveIcon?: LucideIcon;
    title?: string;
}

/**
 * Botón de la cabecera que alterna un estado (por defecto, la
 * visibilidad del overlay).
 */
export default function HeaderToggle({
    active,
    onToggle,
    activeLabel,
    inactiveLabel,
    activeIcon: ActiveIcon = Eye,
    inactiveIcon: InactiveIcon = EyeOff,
    title
}: Readonly<Props>) {
    const { t } = useTranslation();

    const Icon = active ? ActiveIcon : InactiveIcon;

    return (
        <button
            type="button"
            className={`panel-toggle ${active ? "panel-toggle--active" : ""}`}
            aria-pressed={active}
            title={title ?? (active ? t("overlay.hide") : t("overlay.show"))}
            onClick={onToggle}
        >
            <Icon size={15} />

            <span>{active ? (activeLabel ?? t("overlay.visible")) : (inactiveLabel ?? t("overlay.hidden"))}</span>
        </button>
    );
}
