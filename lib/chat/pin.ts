// lib/chat/pin.ts

import { t } from "../../i18n";
import { Platform } from "../../shared/Platform";

/** Fijar mensajes del chat. Solo Twitch lo permite por API: ni Kick ni YouTube tienen cómo hacerlo. */

export type PinnedMessage = {
    messageId: string;
    text: string;
    senderName: string;
    /** null = fijado hasta que acabe el directo. */
    endsAt: string | null;
};

/** Duraciones que admite Twitch (30 s – 30 min); null = hasta que acabe el directo. */
export const PIN_DURATIONS: { label: string; seconds: number | null }[] = [
    { label: "30s", seconds: 30 },
    { label: "1m", seconds: 60 },
    { label: "5m", seconds: 300 },
    { label: "10m", seconds: 600 },
    { label: "20m", seconds: 1200 },
    { label: "30m", seconds: 1800 },
    {
        get label() {
            return t("pin.untilTheStreamEnds");
        },
        seconds: null
    }
];

export function canPin(platform: Platform) {
    return platform === Platform.Twitch;
}

/** Motivo por el que no se puede fijar en cada plataforma sin soporte. */
export const PIN_UNAVAILABLE_REASONS: Partial<Record<Platform, string>> = {
    get [Platform.Kick]() {
        return t("pin.kickDoesntAllowPinningMessagesThrough");
    },
    get [Platform.YouTube]() {
        return t("pin.youtubeDoesntAllowPinningMessagesThrough");
    }
};
