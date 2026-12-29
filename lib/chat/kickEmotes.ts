// lib/chat/kickEmotes.ts

/** Cómo se escribe un emote en un mensaje de Kick: solo con su nombre, sale como texto. */
export function kickEmoteCode({ id, name }: { id: string; name: string }): string {
    return `[emote:${id}:${name}]`;
}

/** El mensaje para Kick: cada palabra que es el nombre de uno de estos emotes (nombre → id), con su código. */
export function toKickMessage(text: string, emotes: ReadonlyMap<string, string>): string {
    if (emotes.size === 0) return text;

    return text.replace(/\S+/g, word => {
        const id = emotes.get(word);

        return id === undefined ? word : kickEmoteCode({ id, name: word });
    });
}
