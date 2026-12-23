// shared/ChatModes.ts

/** Los modos del chat de Twitch; null, desactivado. */
export interface ChatModes {
    /** Segundos entre los mensajes de cada usuario. */
    slow: number | null;
    /** Minutos que hay que llevar siguiendo el canal; 0, basta con seguirlo. */
    followers: number | null;
    subscribers: boolean;
    emotes: boolean;
    /** No deja repetir mensajes. */
    unique: boolean;
}

/** GET /api/twitch/chat-modes de Wavyn - APP: sin los permisos de los modos, solo `needsReconnect`. */
export type ChatModesState = { needsReconnect: true } | { needsReconnect: false; modes: ChatModes; shield: boolean };

/** Los límites de Twitch. */
export const SLOW_SECONDS = { min: 3, max: 120 };
export const MAX_FOLLOWER_MINUTES = 129_600;
