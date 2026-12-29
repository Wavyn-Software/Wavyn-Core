// lib/chat/userCard.ts

import { type MessageKey, t } from "../../i18n";

const DAY_MS = 86_400_000;

/** "hoy", "hace 12 días", "hace 5 meses", "hace 2 años y 3 meses". */
export function timeSince(at: number, now = Date.now()): string {
    const days = Math.floor((now - at) / DAY_MS);

    if (days < 1) return t("time.today");
    if (days < 30) return t("time.ago", { time: t("time.days", { count: days }) });

    const from = new Date(at);
    const to = new Date(now);
    const total =
        (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth() - (to.getDate() < from.getDate() ? 1 : 0);
    const months = Math.max(1, total);
    const years = Math.floor(months / 12);
    const rest = months % 12;

    const inYears = t("time.years", { count: years });
    const inMonths = t("time.months", { count: rest });

    return t("time.ago", {
        time: years === 0 ? inMonths : rest === 0 ? inYears : t("time.and", { first: inYears, second: inMonths })
    });
}

const DURATION_UNITS: [seconds: number, key: MessageKey][] = [
    [86_400, "time.days"],
    [3600, "time.hours"],
    [60, "time.minutes"],
    [1, "time.seconds"]
];

/** "10 minutos", "1 día": la duración en su unidad más grande. */
export function formatDuration(seconds: number): string {
    const [size, key] = DURATION_UNITS.find(([unit]) => seconds >= unit) ?? DURATION_UNITS[3];

    return t(key, { count: Math.round(seconds / size) });
}

/** Algo que se le ha hecho a un usuario. */
export interface Sanction {
    id: string;
    action: string;
    /** Milisegundos. */
    at: number;
    moderator?: string;
    seconds?: number;
    detail?: string;
}

const LABELS: Record<string, MessageKey> = {
    ban: "sanction.ban",
    unban: "sanction.unban",
    untimeout: "sanction.untimeout",
    warn: "sanction.warn",
    delete: "sanction.delete",
    automod_allow: "sanction.automodAllow",
    automod_deny: "sanction.automodDeny",
    approve_unban_request: "sanction.approveUnban",
    deny_unban_request: "sanction.denyUnban",
    mod: "sanction.mod",
    unmod: "sanction.unmod",
    vip: "sanction.vip",
    unvip: "sanction.unvip"
};

/** "Baneado por Moderador", "Timeout de 10 minutos". */
export function describeSanction({ action, moderator, seconds }: Sanction): string {
    const key = LABELS[action];
    const label =
        action !== "timeout"
            ? key
                ? t(key)
                : action
            : seconds
              ? t("sanction.timeoutFor", { duration: formatDuration(seconds) })
              : t("sanction.timeout");

    return moderator ? t("sanction.by", { sanction: label, moderator }) : label;
}

/** Lo que dice la plataforma de un usuario del chat. Las fechas, en milisegundos. */
export interface ViewerInfo {
    avatarUrl?: string;
    createdAt?: number;
    /** Desde cuándo sigue el canal: null si no lo sigue y, si falta, no se sabe. */
    followedAt?: number | null;
    subscribedMonths?: number;
    /** Los seguidores del canal, en la ficha de su dueño. */
    followers?: number;
    /** No se sabe si sigue el canal porque a la cuenta conectada le falta el permiso. */
    needsReconnect?: boolean;
}

/** Un mensaje que ha llegado al chat, aunque ya se haya borrado. */
export interface UserMessage {
    id: string;
    at: number;
    text: string;
    deleted: boolean;
}

/** La ficha de un usuario con sus sanciones y sus mensajes (GET /api/chat/user de Wavyn - APP). */
export interface UserCardData extends ViewerInfo {
    sanctions: Sanction[];
    messages: UserMessage[];
}
