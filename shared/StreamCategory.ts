// shared/StreamCategory.ts

/** Una categoría de Twitch o de Kick (el juego o el tema del directo). */
export interface StreamCategory {
    id: string;
    name: string;
    /** Su portada. */
    image?: string | null;
}
