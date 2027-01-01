// lib/chat/viewerRoles.ts

import type { ChatMessage } from "../../shared/ChatMessage";
import type { Viewer, ViewerRole } from "../../shared/PlatformViewers";

/** Las secciones de la lista de espectadores, en su orden. */
export const VIEWER_GROUPS = ["broadcaster", "bot", "moderator", "vip", "viewer"] as const;

export type ViewerGroup = (typeof VIEWER_GROUPS)[number];

/** Los bots más usados, por su usuario: casi ninguno lleva la insignia de bot. */
const BOTS = new Set([
    "blerp",
    "botisimo",
    "botrix",
    "botrixoficial",
    "coebot",
    "creatisbot",
    "deepbot",
    "dixperbro",
    "fossabot",
    "frostytoolsdotcom",
    "kickbot",
    "kicklet",
    "kofistreambot",
    "logiceftbot",
    "mikuia",
    "mixitupbot",
    "moobot",
    "nightbot",
    "own3d",
    "phantombot",
    "playwithviewersbot",
    "pokemoncommunitygame",
    "pretzelrocks",
    "sery_bot",
    "songlistbot",
    "soundalerts",
    "ssakdook",
    "streamelements",
    "streamlabs",
    "streamstickers",
    "supibot",
    "tangiabot",
    "titlechange_bot",
    "wizebot",
    "wzbot"
]);

/** Las insignias, sin su versión: «moderator:1» o «moderator/1» en Twitch, «moderator» en Kick. */
const badgeNames = ({ badges = [] }: Pick<ChatMessage, "badges">) => badges.map(({ id }) => id.split(/[:/]/)[0]);

/** Lo que es en el canal quien escribe, por sus insignias. */
export function roleOf(message: Pick<ChatMessage, "badges" | "isBroadcaster" | "isModerator">): ViewerRole | undefined {
    const names = badgeNames(message);

    if (message.isBroadcaster || names.includes("broadcaster")) return "broadcaster";
    if (message.isModerator || names.includes("moderator") || names.includes("lead_moderator")) return "moderator";

    return names.includes("vip") ? "vip" : undefined;
}

export const hasBotBadge = (message: Pick<ChatMessage, "badges">) =>
    badgeNames(message).some(name => name === "bot" || name === "bot-badge");

/** La sección en la que sale: un bot, en la suya aunque modere. */
export function groupOf({ username, role, bot }: Pick<Viewer, "username" | "role" | "bot">): ViewerGroup {
    if (role === "broadcaster") return role;
    if (bot || BOTS.has(username.replace(/^@/, "").toLowerCase())) return "bot";

    return role ?? "viewer";
}
