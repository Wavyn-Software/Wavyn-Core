// lib/chat/platforms.ts

import { type SimpleIcon, siKick, siTwitch, siYoutube } from "simple-icons";

import { type ChatPlatformKey, getPlatformSettingKey } from "./fragments";
import type { Platform } from "../../shared/Platform";

export interface ChatPlatformInfo {
    key: ChatPlatformKey;
    icon: SimpleIcon;
    color: string;
}

export const CHAT_PLATFORMS: readonly ChatPlatformInfo[] = [
    { key: "Twitch", icon: siTwitch, color: `#${siTwitch.hex}` },
    { key: "Kick", icon: siKick, color: `#${siKick.hex}` },
    { key: "YouTube", icon: siYoutube, color: `#${siYoutube.hex}` }
];

export const getPlatformColor = (platform: Platform): string =>
    CHAT_PLATFORMS.find(({ key }) => key === getPlatformSettingKey(platform))?.color ?? "#ffffff";

export function platformColorStyle(color: string) {
    return { "--platform-color": color } as React.CSSProperties;
}
