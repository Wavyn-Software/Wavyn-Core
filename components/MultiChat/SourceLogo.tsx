// components/MultiChat/SourceLogo.tsx

import useImageColor from "../../hooks/useImageColor";
import { getPlatformColor } from "../../lib/chat/platforms";
import type { ChatMessage } from "../../shared/ChatMessage";

interface Props {
    platform: ChatMessage["platform"];
    source: NonNullable<ChatMessage["source"]>;
}

/** El logo del canal del que viene el mensaje durante un chat compartido, con el borde de su color. */
export default function SourceLogo({ platform, source }: Readonly<Props>) {
    const { displayName, profileImageUrl } = source;
    const color = useImageColor(profileImageUrl, getPlatformColor(platform));

    return (
        <span
            className="multi-chat-panel__source"
            style={{ borderColor: color }}
        >
            {profileImageUrl ? (
                <img
                    src={profileImageUrl}
                    alt={displayName}
                />
            ) : (
                displayName.charAt(0).toUpperCase()
            )}
        </span>
    );
}
