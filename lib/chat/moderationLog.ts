// lib/chat/moderationLog.ts

import {
    Award,
    Ban,
    Clock3,
    Crown,
    Gauge,
    Heart,
    MessageSquareX,
    Repeat,
    ShieldAlert,
    ShieldCheck,
    ShieldOff,
    Smile,
    Star,
    Trash2,
    TriangleAlert,
    Undo2,
    UserCheck,
    Users,
    type LucideIcon
} from "lucide-react";

import { isModerationLogAction, type ModerationEntry, type ModerationLogAction } from "../../shared/ModerationLog";
import { formatDuration } from "./userCard";

const RED = "#ef4444";
const ORANGE = "#f97316";
const YELLOW = "#eab308";
const GREEN = "#22c55e";
const BLUE = "#3b82f6";
const PURPLE = "#a855f7";
const GRAY = "#94a3b8";

interface ActionStyle {
    icon: LucideIcon;
    color: string;
    label: (entry: ModerationEntry) => string;
}

const fixed = (text: string) => () => text;

/** Cómo se ve cada acción: su icono, su color y su nombre corto. */
const ACTION_STYLES: Record<ModerationLogAction, ActionStyle> = {
    ban: { icon: Ban, color: RED, label: fixed("Baneo") },
    timeout: {
        icon: Clock3,
        color: ORANGE,
        label: ({ seconds }) => (seconds ? `Timeout de ${formatDuration(seconds)}` : "Timeout")
    },
    warn: { icon: TriangleAlert, color: YELLOW, label: fixed("Advertencia") },
    unban: { icon: Undo2, color: GREEN, label: fixed("Desbaneo") },
    untimeout: { icon: Undo2, color: GREEN, label: fixed("Timeout quitado") },
    approve_unban_request: { icon: UserCheck, color: GREEN, label: fixed("Solicitud de desbaneo aceptada") },
    deny_unban_request: { icon: Ban, color: RED, label: fixed("Solicitud de desbaneo rechazada") },
    mod: { icon: Crown, color: PURPLE, label: fixed("Nombrado moderador") },
    unmod: { icon: Crown, color: GRAY, label: fixed("Quitado de moderador") },
    vip: { icon: Star, color: PURPLE, label: fixed("Nombrado VIP") },
    unvip: { icon: Star, color: GRAY, label: fixed("Quitado de VIP") },

    delete: { icon: Trash2, color: ORANGE, label: fixed("Mensaje borrado") },
    automod_allow: { icon: ShieldCheck, color: GREEN, label: fixed("Mensaje de AutoMod aprobado") },
    automod_deny: { icon: MessageSquareX, color: RED, label: fixed("Mensaje de AutoMod rechazado") },
    clear: { icon: Trash2, color: RED, label: fixed("Chat vaciado") },

    slow: {
        icon: Gauge,
        color: BLUE,
        label: ({ seconds }) => (seconds ? `Modo lento: ${formatDuration(seconds)}` : "Modo lento")
    },
    slowoff: { icon: Gauge, color: GRAY, label: fixed("Modo lento desactivado") },
    followers: {
        icon: Heart,
        color: BLUE,
        label: ({ seconds }) => (seconds ? `Solo seguidores de ${formatDuration(seconds)}` : "Solo seguidores")
    },
    followersoff: { icon: Heart, color: GRAY, label: fixed("Solo seguidores desactivado") },
    subscribers: { icon: Star, color: BLUE, label: fixed("Solo suscriptores") },
    subscribersoff: { icon: Star, color: GRAY, label: fixed("Solo suscriptores desactivado") },
    emoteonly: { icon: Smile, color: BLUE, label: fixed("Solo emotes") },
    emoteonlyoff: { icon: Smile, color: GRAY, label: fixed("Solo emotes desactivado") },
    uniquechat: { icon: Repeat, color: BLUE, label: fixed("Mensajes únicos") },
    uniquechatoff: { icon: Repeat, color: GRAY, label: fixed("Mensajes únicos desactivado") },
    shield: { icon: ShieldAlert, color: RED, label: fixed("Modo escudo activado") },
    shieldoff: { icon: ShieldAlert, color: GRAY, label: fixed("Modo escudo desactivado") },

    add_blocked_term: { icon: ShieldOff, color: ORANGE, label: fixed("Término bloqueado") },
    remove_blocked_term: { icon: ShieldOff, color: GRAY, label: fixed("Término desbloqueado") },
    add_permitted_term: { icon: ShieldCheck, color: GREEN, label: fixed("Término permitido") },
    remove_permitted_term: { icon: ShieldCheck, color: GRAY, label: fixed("Término ya no permitido") },
    raid: { icon: Users, color: PURPLE, label: fixed("Raid") },
    unraid: { icon: Users, color: GRAY, label: fixed("Raid cancelada") },

    redemption: { icon: Award, color: YELLOW, label: fixed("Recompensa") }
};

/** El icono, el color y el nombre corto de una acción. */
export function moderationActionStyle(entry: ModerationEntry): { icon: LucideIcon; color: string; label: string } {
    const style = ACTION_STYLES[entry.action];

    return { icon: style.icon, color: style.color, label: style.label(entry) };
}

/** Qué se ha hecho: lo que va después de «Moderador ha» y, si no se sabe quién ha sido, después de «Usuario ha sido». */
const SANCTIONS: Partial<Record<ModerationLogAction, [active: string, passive: string]>> = {
    ban: ["baneado a", "baneado"],
    timeout: ["silenciado a", "silenciado"],
    unban: ["desbaneado a", "desbaneado"],
    untimeout: ["quitado el timeout a", "readmitido en el chat"],
    warn: ["advertido a", "advertido"],
    mod: ["hecho moderador a", "nombrado moderador"],
    unmod: ["quitado de moderador a", "quitado de moderador"],
    vip: ["hecho VIP a", "nombrado VIP"],
    unvip: ["quitado el VIP a", "quitado de VIP"]
};

const OTHERS: Partial<Record<ModerationLogAction, string>> = {
    clear: "vaciado el chat",
    emoteonly: "activado el modo solo emotes",
    emoteonlyoff: "desactivado el modo solo emotes",
    followersoff: "desactivado el modo solo seguidores",
    slowoff: "desactivado el modo lento",
    subscribers: "activado el modo solo suscriptores",
    subscribersoff: "desactivado el modo solo suscriptores",
    uniquechat: "activado los mensajes únicos",
    uniquechatoff: "desactivado los mensajes únicos",
    shield: "activado el modo escudo",
    shieldoff: "desactivado el modo escudo",
    add_blocked_term: "bloqueado un término",
    remove_blocked_term: "quitado un término bloqueado",
    add_permitted_term: "permitido un término",
    remove_permitted_term: "quitado un término permitido",
    unraid: "cancelado la raid"
};

const forSeconds = (seconds: number | undefined, text: string) => (seconds ? ` ${text} ${formatDuration(seconds)}` : "");

function getPhrase({ action, target = "un usuario", seconds }: ModerationEntry): string {
    switch (action) {
        case "timeout":
            return `silenciado a ${target}${forSeconds(seconds, "durante")}`;
        case "delete":
            return `borrado un mensaje de ${target}`;
        case "automod_allow":
            return `aprobado el mensaje de ${target} retenido por AutoMod`;
        case "automod_deny":
            return `rechazado el mensaje de ${target} retenido por AutoMod`;
        case "approve_unban_request":
            return `aceptado la solicitud de desbaneo de ${target}`;
        case "deny_unban_request":
            return `rechazado la solicitud de desbaneo de ${target}`;
        case "slow":
            return `activado el modo lento${forSeconds(seconds, "de")}`;
        case "followers":
            return `activado el modo solo seguidores${forSeconds(seconds, "desde hace")}`;
        case "raid":
            return `iniciado una raid a ${target}`;
        default:
            return OTHERS[action] ?? `${SANCTIONS[action]?.[0]} ${target}`;
    }
}

/** La acción en una frase. Sin moderador, lo que le ha pasado al usuario. */
export function describeEntry(entry: ModerationEntry): string {
    const { action, moderator, target, seconds, source } = entry;
    const passive = SANCTIONS[action]?.[1];

    if (action === "redemption") {
        const points = entry.cost ? ` (${entry.cost.toLocaleString("es-ES")} puntos)` : "";

        return `${target ?? "Alguien"} ha reclamado ${entry.reward ?? "una recompensa"}${points}`;
    }

    const where = source ? ` en el canal de ${source}` : "";

    if (moderator) return `${moderator} ha ${getPhrase(entry)}${where}`;
    if (passive && target)
        return `${target} ha sido ${passive}${forSeconds(action === "timeout" ? seconds : undefined, "durante")}${where}`;

    return `Se ha ${getPhrase(entry)}${where}`;
}

interface ModerateUser {
    user_id: string;
    user_name: string;
    reason?: string | null;
    expires_at?: string;
    message_id?: string;
    message_body?: string;
    moderator_message?: string;
}

/** Lo que se lee de un aviso `channel.moderate`: los datos de cada acción van en un campo con su nombre. */
export type TwitchModerateEvent = {
    action: string;
    moderator_user_name: string;
    source_broadcaster_user_name?: string | null;
    followers?: { follow_duration_minutes: number } | null;
    slow?: { wait_time_seconds: number } | null;
    automod_terms?: { terms: string[] } | null;
    unban_request?: ModerateUser | null;
} & Record<string, unknown>;

/** Una acción de moderación de Twitch; null si es de un tipo que no se conoce. */
export function parseModerate(event: TwitchModerateEvent, at: number): Omit<ModerationEntry, "id" | "platform"> | null {
    const action = event.action.replace(/^shared_chat_/, "");
    if (!isModerationLogAction(action)) return null;

    const user = (event[event.action] ?? event.unban_request ?? {}) as Partial<ModerateUser>;
    const expiresAt = Date.parse(user.expires_at ?? "");

    return {
        action,
        at,
        moderator: event.moderator_user_name,
        target: user.user_name,
        targetId: user.user_id,
        seconds:
            action === "followers"
                ? (event.followers?.follow_duration_minutes ?? 0) * 60
                : action === "slow"
                  ? event.slow?.wait_time_seconds
                  : expiresAt
                    ? Math.max(1, Math.round((expiresAt - at) / 1000))
                    : undefined,
        detail: user.message_body || user.reason || user.moderator_message || event.automod_terms?.terms.join(", ") || undefined,
        // No es de este canal: es de otro del chat compartido.
        source: action === event.action ? undefined : (event.source_broadcaster_user_name ?? undefined),
        ref: user.message_id
    };
}
