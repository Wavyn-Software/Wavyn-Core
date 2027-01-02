// components/Panel/HeaderToggle.tsx

import { Eye, EyeOff, type LucideIcon } from "lucide-react";

import useTranslation from "../../i18n/useTranslation";
import StableLabel from "../ui/StableLabel";

interface Props {
    active: boolean;
    onToggle: () => void;
    activeLabel?: string;
    inactiveLabel?: string;
    activeIcon?: LucideIcon;
    inactiveIcon?: LucideIcon;
    title?: string;
    /** Sin activar, en ámbar: está parado algo que normalmente funciona (p. ej. las alertas). */
    warnInactive?: boolean;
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
    title,
    warnInactive = false
}: Readonly<Props>) {
    const { t } = useTranslation();

    const Icon = active ? ActiveIcon : InactiveIcon;

    return (
        <button
            type="button"
            className={`panel-toggle ${active ? "panel-toggle--active" : warnInactive ? "panel-toggle--paused" : ""}`}
            aria-pressed={active}
            title={title ?? (active ? t("overlay.hide") : t("overlay.show"))}
            onClick={onToggle}
        >
            <Icon size={15} />

            <span>
                <StableLabel
                    options={[inactiveLabel ?? t("overlay.hidden"), activeLabel ?? t("overlay.visible")]}
                    current={active ? 1 : 0}
                />
            </span>
        </button>
    );
}
