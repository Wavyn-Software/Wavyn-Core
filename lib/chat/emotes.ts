// lib/chat/emotes.ts

import SevenTVEmoteService from "../../services/SevenTVEmoteService";
import { Platform } from "../../shared/Platform";
import type { SendPlatform } from "./send";

/** Un emote del selector: al elegirlo se escribe su nombre. */
export interface ChatEmote {
    id: string;
    name: string;
    imageUrl: string;
}

/** De dónde son los emotes: los de 7TV y los de la propia plataforma, los del canal y los de todos. */
export interface ChatEmoteGroup {
    source: "7tv" | "platform";
    scope: "channel" | "global";
    /** Sin ella, valen en todos los chats. */
    platform?: SendPlatform;
    emotes: ChatEmote[];
}

/** Lo que devuelve la app con los emotes de Twitch. */
export interface TwitchEmotes {
    channel: ChatEmote[];
    global: ChatEmote[];
}

interface Sources {
    /** El id del canal en cada plataforma donde se va a escribir. */
    channels: Partial<Record<SendPlatform, string | null>>;
    /** Los emotes de Twitch del canal (cada app, a su servidor). */
    loadTwitch: (channelId: string) => Promise<TwitchEmotes>;
}

/**
 * Los emotes que se pueden escribir, por grupos: primero los del canal. Kick no tiene ninguna forma oficial de saber los
 * suyos: allí, solo los de 7TV. Si falla un origen, están los demás.
 */
export async function loadChatEmotes({ channels, loadTwitch }: Sources): Promise<ChatEmoteGroup[]> {
    const { twitch, kick } = channels;

    const [twitchEmotes, twitch7tv, kick7tv, global7tv] = await Promise.all([
        twitch
            ? loadTwitch(twitch).catch((error: unknown): TwitchEmotes => {
                  console.warn("[MultiChat] No se pudieron cargar los emotes de Twitch:", error);

                  return { channel: [], global: [] };
              })
            : { channel: [], global: [] },
        twitch ? SevenTVEmoteService.loadChannel(Platform.Twitch, twitch) : [],
        kick ? SevenTVEmoteService.loadChannel(Platform.Kick, kick) : [],
        SevenTVEmoteService.loadGlobal()
    ]);

    // El mismo canal puede usar los mismos emotes de 7TV en Twitch y en Kick: entonces, una sola vez
    const shared = new Set(twitch7tv.map(({ id }) => id));
    const same = twitch7tv.length > 0 && twitch7tv.length === kick7tv.length && kick7tv.every(({ id }) => shared.has(id));

    const groups: ChatEmoteGroup[] = [
        { source: "platform", scope: "channel", platform: Platform.Twitch, emotes: twitchEmotes.channel },
        ...(same
            ? [{ source: "7tv" as const, scope: "channel" as const, emotes: twitch7tv }]
            : [
                  { source: "7tv" as const, scope: "channel" as const, platform: Platform.Twitch as const, emotes: twitch7tv },
                  { source: "7tv" as const, scope: "channel" as const, platform: Platform.Kick as const, emotes: kick7tv }
              ]),
        { source: "7tv", scope: "global", emotes: global7tv },
        { source: "platform", scope: "global", platform: Platform.Twitch, emotes: twitchEmotes.global }
    ];

    return groups.filter(({ emotes }) => emotes.length > 0);
}

/** Los grupos con los emotes cuyo nombre contiene lo buscado. */
export function filterEmotes(groups: readonly ChatEmoteGroup[], search: string): ChatEmoteGroup[] {
    const query = search.trim().toLowerCase();
    if (!query) return [...groups];

    return groups
        .map(group => ({ ...group, emotes: group.emotes.filter(({ name }) => name.toLowerCase().includes(query)) }))
        .filter(({ emotes }) => emotes.length > 0);
}

/** Escribe el emote en el texto donde está el cursor, separado por espacios (si no, no se reconoce). */
export function insertEmote(text: string, name: string, start: number, end: number): { text: string; cursor: number } {
    const before = text.slice(0, start);
    const after = text.slice(end);
    const inserted = `${before && !/\s$/.test(before) ? " " : ""}${name}${/^\s/.test(after) ? "" : " "}`;

    return { text: before + inserted + after, cursor: before.length + inserted.length + (/^\s/.test(after) ? 1 : 0) };
}
