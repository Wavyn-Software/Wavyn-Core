// components/Moderation/TwitchOnlySection.tsx

import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import { Platform } from "../../shared/Platform";
import PanelSection from "../Panel/PanelSection";
import PlatformTitle from "../Panel/PlatformTitle";

export type ModerationLayout = "panel" | "columns";

interface Props {
    /**
     * `panel`: una sección de panel, con el título y la descripción (Wavyn - APP). `columns`: una columna por plataforma,
     * para un módulo que ya tiene su título (la página de moderación de Wavyn - Moderation).
     */
    layout: ModerationLayout;
    title: string;
    /** Qué hace, en Twitch. */
    description: string;
    /** Lo que Kick no tiene en su API ("términos bloqueados"). */
    kickMissing: string;
    /** El chat de Kick, donde se gestiona; sin él, no se habla de Kick. */
    kickLink?: string | null;
    openLink: (url: string) => void;
    children: ReactNode;
}

/** Algo que solo tiene la API de Twitch (términos bloqueados, solicitudes de desbaneo): en Kick, se abre su chat. */
export default function TwitchOnlySection({ layout, title, description, kickMissing, kickLink, openLink, children }: Readonly<Props>) {
    const openKick = (withTitle = false) =>
        kickLink && (
            <button
                type="button"
                className="panel-button"
                title={withTitle ? `Kick no tiene ${kickMissing} en su API` : undefined}
                onClick={() => openLink(kickLink)}
            >
                Abrir el chat de Kick
                <ExternalLink size={13} />
            </button>
        );

    if (layout === "columns") {
        return (
            <div className="moderation-modes">
                <section>
                    {kickLink && <PlatformTitle platform={Platform.Twitch} />}

                    <p className="moderation-tools__notice">{description}</p>

                    {children}
                </section>

                {kickLink && (
                    <section>
                        <PlatformTitle platform={Platform.Kick} />

                        <p>Kick no tiene {kickMissing} en su API: se gestionan en su chat.</p>

                        {openKick()}
                    </section>
                )}
            </div>
        );
    }

    return (
        <PanelSection
            title={title}
            description={description}
        >
            {children}

            {kickLink && <div className="moderation-tools__links">{openKick(true)}</div>}
        </PanelSection>
    );
}
