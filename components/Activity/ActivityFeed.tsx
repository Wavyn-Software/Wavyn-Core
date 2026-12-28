// components/Activity/ActivityFeed.tsx

import type { LucideIcon } from "lucide-react";
import { Activity } from "lucide-react";
import { type CSSProperties, Fragment, type ReactNode } from "react";
import { type SimpleIcon, siKick, siTwitch, siYoutube } from "simple-icons";

import { formatDate, t } from "../../i18n";
import useTranslation from "../../i18n/useTranslation";
import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import SimpleIconComponent from "../Icons/SimpleIconComponent";

/*
 * Las listas de eventos por días (styles/Pages/_ActivityFeed.scss): el feed de actividad, el historial de moderación...
 * Cada fila: su plataforma, su tipo (con su icono y su color), quién y la hora; debajo, el mensaje.
 */

const PLATFORM_ICONS: Record<Platform, SimpleIcon> = {
    [Platform.Twitch]: siTwitch,
    [Platform.Kick]: siKick,
    [Platform.YouTube]: siYoutube
};

const FULL: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "medium" };
const TIME: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
const DAY: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };

export function dayKey(timestamp: number) {
    const date = new Date(timestamp);

    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** «Hoy», «Ayer» o el día entero. */
export function dayLabel(timestamp: number, now = Date.now()) {
    if (dayKey(timestamp) === dayKey(now)) return t("activity.today");
    if (dayKey(timestamp) === dayKey(now - 86_400_000)) return t("activity.yesterday");

    const label = formatDate(timestamp, DAY);

    return label.charAt(0).toUpperCase() + label.slice(1);
}

interface ItemProps {
    platform: Platform;
    /** El tipo: su icono, su color y su nombre corto. */
    icon: LucideIcon;
    color: string;
    label: string;
    /** Milisegundos. */
    at: number;
    /** Reciente: se marca. */
    isNew?: boolean;
    /** Tras el tipo (p. ej. la cantidad). */
    badges?: ReactNode;
    /** Quién, o lo que ha pasado. */
    who: ReactNode;
    /** Su texto entero, si no cabe. */
    whoTitle?: string;
    /** Antes de la hora (p. ej. el estado o un botón). */
    meta?: ReactNode;
    /** Tras la hora (p. ej. «hace 5 minutos»). */
    timeSuffix?: string;
    /** Lo que ha escrito, o el motivo. */
    message?: string | null;
    /** Debajo de todo (p. ej. aceptar o rechazar un canje). */
    children?: ReactNode;
}

export function ActivityFeedItem({
    platform,
    icon: Icon,
    color,
    label,
    at,
    isNew = false,
    badges,
    who,
    whoTitle,
    meta,
    timeSuffix,
    message,
    children
}: Readonly<ItemProps>) {
    const { t, formatDate } = useTranslation();

    const platformIcon = PLATFORM_ICONS[platform];
    const date = new Date(at);

    return (
        <li
            className={`activity-feed__item ${isNew ? "activity-feed__item--new" : ""}`}
            style={{ "--event-color": color } as CSSProperties}
        >
            <div className="activity-feed__row">
                <span
                    className="activity-feed__platform"
                    title={PLATFORM_LABELS[platform] ?? platform}
                >
                    {platformIcon ? (
                        <SimpleIconComponent
                            icon={platformIcon}
                            color={`#${platformIcon.hex}`}
                            size={14}
                        />
                    ) : (
                        <Activity size={14} />
                    )}
                </span>

                <div className="activity-feed__badges">
                    {isNew && <span className="activity-feed__new">{t("activity.new")}</span>}

                    <span className="activity-feed__type">
                        <Icon size={12} />
                        {label}
                    </span>

                    {badges}
                </div>

                <div
                    className="activity-feed__who"
                    title={whoTitle}
                >
                    {who}
                </div>

                <div className="activity-feed__meta">
                    {meta}

                    <time
                        dateTime={date.toISOString()}
                        title={formatDate(date, FULL)}
                    >
                        {formatDate(date, TIME)}
                        {timeSuffix}
                    </time>
                </div>
            </div>

            {message && <p className="activity-feed__message">{message}</p>}

            {children}
        </li>
    );
}

interface DaysProps<T> {
    /** Lo más reciente primero. */
    items: readonly T[];
    /** Milisegundos. */
    timeOf: (item: T) => number;
    render: (item: T) => ReactNode;
    /** Para «Hoy» y «Ayer»; sin ella, la hora de ahora. */
    now?: number;
}

/** Los eventos por días, con el día encima de cada grupo. */
export function ActivityFeedDays<T>({ items, timeOf, render, now }: Readonly<DaysProps<T>>) {
    // Los días («Hoy»...) cambian con el idioma
    useTranslation();
    const groups: { key: string; label: string; items: T[] }[] = [];

    for (const item of items) {
        const at = timeOf(item);
        const key = dayKey(at);
        const last = groups.at(-1);

        if (last?.key === key) last.items.push(item);
        else groups.push({ key, label: dayLabel(at, now), items: [item] });
    }

    return (
        <>
            {groups.map(group => (
                <Fragment key={group.key}>
                    <h2 className="activity-feed__day">
                        <span>{group.label}</span>
                    </h2>

                    <ul className="activity-feed__list">{group.items.map(render)}</ul>
                </Fragment>
            ))}
        </>
    );
}
