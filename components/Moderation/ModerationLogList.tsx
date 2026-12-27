// components/Moderation/ModerationLogList.tsx

import { type CSSProperties, Fragment, memo } from "react";
import { type SimpleIcon, siKick, siTwitch, siYoutube } from "simple-icons";

import { describeEntry, moderationActionStyle } from "../../lib/chat/moderationLog";
import type { ModerationEntry, RedemptionStatus } from "../../shared/ModerationLog";
import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import SimpleIconComponent from "../Icons/SimpleIconComponent";

const PLATFORM_ICONS: Record<Platform, SimpleIcon> = {
    [Platform.Twitch]: siTwitch,
    [Platform.Kick]: siKick,
    [Platform.YouTube]: siYoutube
};

const STATUS_LABELS: Record<RedemptionStatus, string> = { pending: "Pendiente", accepted: "Aceptada", rejected: "Rechazada" };

const timeFormat = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" });
const fullFormat = new Intl.DateTimeFormat("es-ES", { dateStyle: "full", timeStyle: "medium" });
const dayFormat = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function dayKey(timestamp: number) {
    const date = new Date(timestamp);

    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(timestamp: number) {
    const now = Date.now();

    if (dayKey(timestamp) === dayKey(now)) return "Hoy";
    if (dayKey(timestamp) === dayKey(now - 86_400_000)) return "Ayer";

    const label = dayFormat.format(new Date(timestamp));

    return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Una acción: su plataforma, su tipo (con su icono y su color), lo que ha pasado en una frase y la hora. */
function LogItem({ entry }: Readonly<{ entry: ModerationEntry }>) {
    const { icon: Icon, color, label } = moderationActionStyle(entry);
    const platform = PLATFORM_ICONS[entry.platform];
    const date = new Date(entry.at);
    const sentence = describeEntry(entry);

    return (
        <li
            className="activity-feed__item"
            style={{ "--event-color": color } as CSSProperties}
        >
            <div className="activity-feed__row">
                <span
                    className="activity-feed__platform"
                    title={PLATFORM_LABELS[entry.platform] ?? entry.platform}
                >
                    {platform && (
                        <SimpleIconComponent
                            icon={platform}
                            color={`#${platform.hex}`}
                            size={14}
                        />
                    )}
                </span>

                <div className="activity-feed__badges">
                    <span className="activity-feed__type">
                        <Icon size={12} />
                        {label}
                    </span>
                </div>

                <div
                    className="activity-feed__who"
                    title={sentence}
                >
                    <strong>{sentence}</strong>
                </div>

                <div className="activity-feed__meta">
                    {entry.status && (
                        <span className={`activity-feed__status activity-feed__status--${entry.status}`}>
                            {STATUS_LABELS[entry.status]}
                        </span>
                    )}

                    <time
                        dateTime={date.toISOString()}
                        title={fullFormat.format(date)}
                    >
                        {timeFormat.format(date)}
                    </time>
                </div>
            </div>

            {entry.detail && <p className="activity-feed__message">{entry.detail}</p>}
        </li>
    );
}

/**
 * El historial de moderación, por días, lo más reciente primero: quién ha hecho qué en el canal (sanciones, mensajes
 * borrados, AutoMod, ajustes del chat) y las recompensas reclamadas.
 */
function ModerationLogList({ entries }: Readonly<{ entries: readonly ModerationEntry[] }>) {
    const groups: { key: string; label: string; items: ModerationEntry[] }[] = [];

    for (const entry of entries) {
        const key = dayKey(entry.at);
        const last = groups.at(-1);

        if (last?.key === key) last.items.push(entry);
        else groups.push({ key, label: dayLabel(entry.at), items: [entry] });
    }

    return (
        <div className="activity-feed">
            {groups.map(group => (
                <Fragment key={group.key}>
                    <h2 className="activity-feed__day">
                        <span>{group.label}</span>
                    </h2>

                    <ul className="activity-feed__list">
                        {group.items.map(entry => (
                            <LogItem
                                key={entry.id}
                                entry={entry}
                            />
                        ))}
                    </ul>
                </Fragment>
            ))}
        </div>
    );
}

/** Con `memo`: no se vuelve a dibujar con cada mensaje del chat. */
export default memo(ModerationLogList);
