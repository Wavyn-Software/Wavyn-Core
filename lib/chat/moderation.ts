// lib/chat/moderation.ts

import { Platform } from "../../shared/Platform";

/** Las acciones de moderación del Multi Chat. Cada app las envía a su servidor. */
export type ModerationAction = "ban" | "timeout" | "warn" | "deleteMessage";

/** Acciones de moderación disponibles en cada plataforma. */
const CAPABILITIES: Record<Platform, readonly ModerationAction[]> = {
    [Platform.Twitch]: ["ban", "timeout", "warn", "deleteMessage"],
    [Platform.Kick]: ["ban", "timeout", "deleteMessage"],
    [Platform.YouTube]: ["deleteMessage"]
};

export function canModerate(platform: Platform, action: ModerationAction) {
    return CAPABILITIES[platform].includes(action);
}
