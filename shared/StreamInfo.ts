// shared/StreamInfo.ts

import type { Platform } from "./Platform";
import type { StreamCategory } from "./StreamCategory";

/** Donde se cambian el título y la categoría del directo (YouTube, solo el título). */
export type StreamInfoPlatform = Platform.Twitch | Platform.Kick | Platform.YouTube;

/** El título y la categoría del directo en una plataforma, y si se pueden cambiar desde aquí. */
export interface PlatformStreamInfo {
    title: string;
    category: StreamCategory | null;
    /** Por qué no se puede cambiar desde aquí (se cambia en su página), o null si se puede. */
    blocked: string | null;
    /** A la cuenta le faltan permisos: se ofrece volver a conectarla. */
    needsReconnect?: boolean;
    /** El título más largo que admite. */
    maxTitle?: number;
    /** Su página para cambiarlo. */
    link?: string;
}

/** Lo que se sabe de una plataforma: su información o por qué no se ha podido leer. */
export type StreamInfoState = { info: PlatformStreamInfo } | { error: string };

/** Lo que se cambia en una plataforma. */
export interface StreamInfoChanges {
    title?: string;
    categoryId?: string;
}
