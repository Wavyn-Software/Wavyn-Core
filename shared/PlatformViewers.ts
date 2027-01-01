// shared/PlatformViewers.ts

import type { Platform } from "./Platform";

/** El directo de una plataforma (GET /api/viewers de cada app). */
export interface PlatformViewers {
    /** Con una cuenta conectada, o un canal elegido. */
    connected: boolean;
    live: boolean;
    /** Null si no está en directo o la plataforma no lo dice (YouTube, si está oculto). */
    viewers: number | null;
}

export type Viewers = Record<Platform, PlatformViewers>;

export interface Viewer {
    id: string;
    username: string;
    displayName: string;
}

/** Quién está en el chat de Twitch (GET /api/twitch/chatters de cada app). */
export interface Chatters {
    users?: Viewer[];
    total?: number;
    /** A la cuenta le falta el permiso. */
    needsReconnect?: boolean;
}
