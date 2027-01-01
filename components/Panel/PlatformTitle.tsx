// components/Panel/PlatformTitle.tsx

import type { CSSProperties } from "react";

import { type SimpleIcon, siKick, siTwitch, siYoutube } from "simple-icons";

import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import SimpleIconComponent from "../Icons/SimpleIconComponent";

const ICONS: Record<Platform, SimpleIcon> = {
    [Platform.Twitch]: siTwitch,
    [Platform.Kick]: siKick,
    [Platform.YouTube]: siYoutube
};

/** El color de la plataforma en `--platform-color`, para los estilos que lo usan. */
export const platformStyle = (platform: Platform) => ({ "--platform-color": `#${ICONS[platform].hex}` }) as CSSProperties;

/** El icono de una plataforma, del color del texto. */
export const PlatformIcon = ({ platform, size = 14 }: Readonly<{ platform: Platform; size?: number }>) => (
    <SimpleIconComponent
        icon={ICONS[platform]}
        color="currentColor"
        size={size}
    />
);

/** El título de la columna de una plataforma: su icono, con su color, y su nombre. */
export default function PlatformTitle({ platform }: Readonly<{ platform: Platform }>) {
    return (
        <h3 style={platformStyle(platform)}>
            <PlatformIcon platform={platform} />
            {PLATFORM_LABELS[platform]}
        </h3>
    );
}
