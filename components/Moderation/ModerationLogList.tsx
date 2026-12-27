// components/Moderation/ModerationLogList.tsx

import { memo } from "react";

import { describeEntry, moderationActionStyle } from "../../lib/chat/moderationLog";
import type { ModerationEntry, RedemptionStatus } from "../../shared/ModerationLog";
import { ActivityFeedDays, ActivityFeedItem } from "../Activity/ActivityFeed";

const STATUS_LABELS: Record<RedemptionStatus, string> = { pending: "Pendiente", accepted: "Aceptada", rejected: "Rechazada" };

/** Una acción: su plataforma, su tipo (con su icono y su color), lo que ha pasado en una frase y la hora. */
function LogItem({ entry }: Readonly<{ entry: ModerationEntry }>) {
    const { icon, color, label } = moderationActionStyle(entry);
    const sentence = describeEntry(entry);

    return (
        <ActivityFeedItem
            platform={entry.platform}
            icon={icon}
            color={color}
            label={label}
            at={entry.at}
            who={<strong>{sentence}</strong>}
            whoTitle={sentence}
            meta={
                entry.status && (
                    <span className={`activity-feed__status activity-feed__status--${entry.status}`}>
                        {STATUS_LABELS[entry.status]}
                    </span>
                )
            }
            message={entry.detail}
        />
    );
}

/**
 * El historial de moderación, por días, lo más reciente primero: quién ha hecho qué en el canal (sanciones, mensajes
 * borrados, AutoMod, ajustes del chat) y las recompensas reclamadas.
 */
function ModerationLogList({ entries }: Readonly<{ entries: readonly ModerationEntry[] }>) {
    return (
        <div className="activity-feed">
            <ActivityFeedDays
                items={entries}
                timeOf={entry => entry.at}
                render={entry => (
                    <LogItem
                        key={entry.id}
                        entry={entry}
                    />
                )}
            />
        </div>
    );
}

/** Con `memo`: no se vuelve a dibujar con cada mensaje del chat. */
export default memo(ModerationLogList);
