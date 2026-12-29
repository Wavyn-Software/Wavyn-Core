// lib/chat/emoteTabs.ts

import type { ChatEmote, ChatEmoteGroup } from "./emotes";

/** Un emote con el grupo de donde es. */
export interface PickedEmote {
    emote: ChatEmote;
    group: ChatEmoteGroup;
}

/** Lo que enseña una pestaña del selector: los grupos de un origen. Los de 7TV, los del canal y los de todos. */
export interface EmoteFilter {
    source: ChatEmoteGroup["source"];
    platform: NonNullable<ChatEmoteGroup["platform"]>;
    scope?: ChatEmoteGroup["scope"];
}

export function filterGroups(groups: readonly ChatEmoteGroup[], { source, platform, scope }: EmoteFilter): ChatEmoteGroup[] {
    return groups.filter(
        group => group.source === source && (!group.platform || group.platform === platform) && (!scope || group.scope === scope)
    );
}

/**
 * Todos los grupos. El mismo canal puede usar los mismos emotes de 7TV en Twitch y en Kick: entonces, una sola vez y sin
 * decir de qué chat son.
 */
export function mergeGroups(groups: readonly ChatEmoteGroup[]): ChatEmoteGroup[] {
    const [first, second] = groups.filter(({ source, scope }) => source === "7tv" && scope === "channel");
    if (!first || !second || first.emotes.length !== second.emotes.length) return [...groups];

    const ids = new Set(first.emotes.map(({ id }) => id));
    if (!second.emotes.every(({ id }) => ids.has(id))) return [...groups];

    return groups
        .filter(group => group !== second)
        .map(group => (group === first ? { source: first.source, scope: first.scope, emotes: first.emotes } : group));
}

/** Los que se guardan, para que siempre haya de los chats elegidos. */
const MAX_RECENT = 60;

/** Un emote en los recientes. Uno de 7TV es el mismo en todos los chats. */
export function recentKey({ emote, group }: PickedEmote): string {
    return `${group.source === "7tv" ? "7tv" : group.platform}:${emote.id}`;
}

/** Los recientes con el que se acaba de elegir, el primero. */
export function addRecent(recent: readonly string[], key: string): string[] {
    return [key, ...recent.filter(other => other !== key)].slice(0, MAX_RECENT);
}

/** Los recientes que se pueden escribir en los chats elegidos: los de otro canal no están en sus grupos. */
export function findRecent(recent: readonly string[], groups: readonly ChatEmoteGroup[]): PickedEmote[] {
    const available = new Map<string, PickedEmote>();

    for (const group of groups) {
        for (const emote of group.emotes) {
            const key = recentKey({ emote, group });
            if (!available.has(key)) available.set(key, { emote, group });
        }
    }

    return recent.flatMap(key => available.get(key) ?? []);
}
