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

import { type MessageKey, t } from "../../i18n";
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
    label: MessageKey;
    /** Con la duración, si la tiene. */
    labelFor?: MessageKey;
}

/** Cómo se ve cada acción: su icono, su color y su nombre corto. */
const ACTION_STYLES: Record<ModerationLogAction, ActionStyle> = {
    ban: { icon: Ban, color: RED, label: "moderationLog.label.ban" },
    timeout: {
        icon: Clock3,
        color: ORANGE,
        label: "moderationLog.label.timeout",
        labelFor: "moderationLog.label.timeoutFor"
    },
    warn: { icon: TriangleAlert, color: YELLOW, label: "moderationLog.label.warn" },
    unban: { icon: Undo2, color: GREEN, label: "moderationLog.label.unban" },
    untimeout: { icon: Undo2, color: GREEN, label: "moderationLog.label.untimeout" },
    approve_unban_request: { icon: UserCheck, color: GREEN, label: "moderationLog.label.approve_unban_request" },
    deny_unban_request: { icon: Ban, color: RED, label: "moderationLog.label.deny_unban_request" },
    mod: { icon: Crown, color: PURPLE, label: "moderationLog.label.mod" },
    unmod: { icon: Crown, color: GRAY, label: "moderationLog.label.unmod" },
    vip: { icon: Star, color: PURPLE, label: "moderationLog.label.vip" },
    unvip: { icon: Star, color: GRAY, label: "moderationLog.label.unvip" },

    delete: { icon: Trash2, color: ORANGE, label: "moderationLog.label.delete" },
    automod_allow: { icon: ShieldCheck, color: GREEN, label: "moderationLog.label.automod_allow" },
    automod_deny: { icon: MessageSquareX, color: RED, label: "moderationLog.label.automod_deny" },
    clear: { icon: Trash2, color: RED, label: "moderationLog.label.clear" },

    slow: {
        icon: Gauge,
        color: BLUE,
        label: "moderationLog.label.slow",
        labelFor: "moderationLog.label.slowFor"
    },
    slowoff: { icon: Gauge, color: GRAY, label: "moderationLog.label.slowoff" },
    followers: {
        icon: Heart,
        color: BLUE,
        label: "moderationLog.label.followers",
        labelFor: "moderationLog.label.followersFor"
    },
    followersoff: { icon: Heart, color: GRAY, label: "moderationLog.label.followersoff" },
    subscribers: { icon: Star, color: BLUE, label: "moderationLog.label.subscribers" },
    subscribersoff: { icon: Star, color: GRAY, label: "moderationLog.label.subscribersoff" },
    emoteonly: { icon: Smile, color: BLUE, label: "moderationLog.label.emoteonly" },
    emoteonlyoff: { icon: Smile, color: GRAY, label: "moderationLog.label.emoteonlyoff" },
    uniquechat: { icon: Repeat, color: BLUE, label: "moderationLog.label.uniquechat" },
    uniquechatoff: { icon: Repeat, color: GRAY, label: "moderationLog.label.uniquechatoff" },
    shield: { icon: ShieldAlert, color: RED, label: "moderationLog.label.shield" },
    shieldoff: { icon: ShieldAlert, color: GRAY, label: "moderationLog.label.shieldoff" },

    add_blocked_term: { icon: ShieldOff, color: ORANGE, label: "moderationLog.label.add_blocked_term" },
    remove_blocked_term: { icon: ShieldOff, color: GRAY, label: "moderationLog.label.remove_blocked_term" },
    add_permitted_term: { icon: ShieldCheck, color: GREEN, label: "moderationLog.label.add_permitted_term" },
    remove_permitted_term: { icon: ShieldCheck, color: GRAY, label: "moderationLog.label.remove_permitted_term" },
    raid: { icon: Users, color: PURPLE, label: "moderationLog.label.raid" },
    unraid: { icon: Users, color: GRAY, label: "moderationLog.label.unraid" },

    redemption: { icon: Award, color: YELLOW, label: "moderationLog.label.redemption" }
};

/** El icono, el color y el nombre corto de una acción. */
export function moderationActionStyle(entry: ModerationEntry): { icon: LucideIcon; color: string; label: string } {
    const style = ACTION_STYLES[entry.action];

    return {
        icon: style.icon,
        color: style.color,
        label: entry.seconds && style.labelFor ? t(style.labelFor, { duration: formatDuration(entry.seconds) }) : t(style.label)
    };
}

/** Lo que le ha pasado al usuario, si no se sabe quién lo ha hecho («Usuario ha sido baneado»). */
const PASSIVE: Partial<Record<ModerationLogAction, MessageKey>> = {
    ban: "moderationLog.was.ban",
    timeout: "moderationLog.was.timeout",
    unban: "moderationLog.was.unban",
    untimeout: "moderationLog.was.untimeout",
    warn: "moderationLog.was.warn",
    mod: "moderationLog.was.mod",
    unmod: "moderationLog.was.unmod",
    vip: "moderationLog.was.vip",
    unvip: "moderationLog.was.unvip"
};

/** Lo que ha hecho el moderador: lo que va después de «Moderador ha». */
function getPhrase({ action, target = t("moderationLog.aUser"), seconds }: ModerationEntry): string {
    if (seconds && (action === "timeout" || action === "slow" || action === "followers")) {
        return t(`moderationLog.did.${action}For`, { target, duration: formatDuration(seconds) });
    }

    return t(`moderationLog.did.${action}`, { target });
}

function getText(entry: ModerationEntry): string {
    const { action, moderator, target, seconds } = entry;
    const passive = PASSIVE[action];

    if (moderator) return t("moderationLog.by", { moderator, action: getPhrase(entry) });

    if (passive && target) {
        const what =
            action === "timeout" && seconds
                ? t("moderationLog.was.timeoutFor", { duration: formatDuration(seconds) })
                : t(passive);

        return t("moderationLog.passive", { target, action: what });
    }

    return t("moderationLog.unknown", { action: getPhrase(entry) });
}

/** La acción en una frase. Sin moderador, lo que le ha pasado al usuario. */
export function describeEntry(entry: ModerationEntry): string {
    if (entry.action === "redemption") {
        const user = entry.target ?? t("moderationLog.someone");
        const reward = entry.reward ?? t("moderationLog.aReward");

        return entry.cost
            ? t("moderationLog.redeemedFor", { user, reward, cost: entry.cost })
            : t("moderationLog.redeemed", { user, reward });
    }

    const text = getText(entry);

    return entry.source ? t("moderationLog.inChannel", { text, channel: entry.source }) : text;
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
