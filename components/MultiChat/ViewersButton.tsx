// components/MultiChat/ViewersButton.tsx

import { Users } from "lucide-react";

import { formatNumber } from "../../i18n";
import useTranslation from "../../i18n/useTranslation";
import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import type { Viewers } from "../../shared/PlatformViewers";
import { PlatformIcon, platformStyle } from "../Panel/PlatformTitle";

interface Props {
    viewers: Viewers | null;
    active: boolean;
    onToggle: () => void;
}

/** Los espectadores de las plataformas en directo; al pulsarlo, quiénes son. */
export default function ViewersButton({ viewers, active, onToggle }: Readonly<Props>) {
    const { t } = useTranslation();

    const live = Object.values(Platform).filter(platform => viewers?.[platform]?.live);

    return (
        <button
            type="button"
            className={`panel-toggle viewers-button ${active ? "panel-toggle--active" : ""}`}
            aria-pressed={active}
            title={active ? t("viewers.hide") : t("viewers.show")}
            onClick={onToggle}
        >
            <Users size={15} />

            {live.length === 0 ? (
                <span>{t("viewers.title")}</span>
            ) : (
                live.map(platform => {
                    const count = viewers?.[platform].viewers;

                    return (
                        <b
                            key={platform}
                            className="viewers-button__platform"
                            style={platformStyle(platform)}
                            aria-label={PLATFORM_LABELS[platform]}
                        >
                            <span className="viewers-button__icon">
                                <PlatformIcon platform={platform} />
                            </span>
                            {typeof count === "number" ? formatNumber(count) : "–"}
                        </b>
                    );
                })
            )}
        </button>
    );
}
