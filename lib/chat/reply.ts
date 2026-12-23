// lib/chat/reply.ts

import type { ChatMessage } from "../../shared/ChatMessage";
import { Platform } from "../../shared/Platform";

/**
 * Las respuestas: Twitch y Kick tienen respuestas reales; YouTube no, así que se envía un mensaje que menciona al autor
 * (@nombre). Cada app las envía a su servidor.
 */
const MAX_LENGTH: Record<Platform, number> = {
    [Platform.Twitch]: 500,
    [Platform.Kick]: 500,
    // YouTube limita a 200 caracteres, incluida la mención "@autor ".
    [Platform.YouTube]: 200
};

/** La mención con la que se responde en YouTube. El nombre ya puede empezar por "@" (es el identificador del canal). */
export const replyMention = (message: ChatMessage) => `@${message.user.displayName.replace(/^@/, "")} `;

/** Lo que se puede escribir en la respuesta: en YouTube, sin la mención. */
export function getReplyMaxLength(message: ChatMessage) {
    const max = MAX_LENGTH[message.platform];

    return message.platform === Platform.YouTube ? max - replyMention(message).length : max;
}
