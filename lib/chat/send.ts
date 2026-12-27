// lib/chat/send.ts

import { Platform } from "../../shared/Platform";

/** Donde se pueden enviar mensajes nuevos: solo Twitch y Kick (YouTube necesita un chat en directo activo). */
export const SEND_PLATFORMS = [Platform.Twitch, Platform.Kick] as const;

export type SendPlatform = (typeof SEND_PLATFORMS)[number];

/** Límite de caracteres de Twitch y Kick. */
export const SEND_MAX_LENGTH = 500;

/** Lo que ha pasado al enviar un mensaje a una plataforma. */
export type SendResult = {
    platform: Platform;
    success: boolean;
    error?: string;
};
