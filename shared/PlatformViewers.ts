// shared/PlatformViewers.ts

import type { Platform } from "./Platform";

/** El directo de una plataforma (GET /api/viewers de cada app). */
export interface PlatformViewers {
    /** Con una cuenta conectada, o un canal elegido. */
    connected: boolean;
    live: boolean;
    /** Null si no está en directo o la plataforma no lo dice (YouTube, si está oculto). */
    viewers: number | null;
    /** Quienes tienen abierto el canal en Wavyn - Moderation: cuentan como espectadores. */
    mods?: Viewer[];
}

export type Viewers = Record<Platform, PlatformViewers>;

/** Lo que es alguien en el canal. Sin él, un espectador más (o no se sabe). */
export type ViewerRole = "broadcaster" | "moderator" | "vip";

export interface Viewer {
    id: string;
    username: string;
    displayName: string;
    role?: ViewerRole;
    /** Con la insignia de bot de la plataforma. */
    bot?: boolean;
}

/**
 * Quién está en el chat de Twitch (GET /api/twitch/chatters de cada app). Twitch solo dice quién modera y quién es VIP al
 * dueño del canal.
 */
export interface Chatters {
    users?: Viewer[];
    total?: number;
    /** A la cuenta le falta el permiso. */
    needsReconnect?: boolean;
}
