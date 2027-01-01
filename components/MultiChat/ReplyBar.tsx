// components/MultiChat/ReplyBar.tsx

import { CornerUpLeft, SendHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { t } from "../../i18n";
import PlatformBadge from "./PlatformBadge";

import { getReplyMaxLength } from "../../lib/chat/reply";

import type { ChatMessage } from "../../shared/ChatMessage";
import { Platform } from "../../shared/Platform";
import StableLabel from "../ui/StableLabel";

interface Props {
    message: ChatMessage;
    sending: boolean;
    onSend: (text: string) => void;
    onCancel: () => void;
}

/**
 * Barra fija bajo el chat para responder a un mensaje.
 * Enter envía, Escape cancela.
 */
export default function ReplyBar({ message, sending, onSend, onCancel }: Readonly<Props>) {
    const [text, setText] = useState("");

    const inputRef = useRef<HTMLInputElement>(null);

    const maxLength = getReplyMaxLength(message);
    const quoted = message.fragments?.map(fragment => fragment.text ?? "").join("") ?? "";

    // Al cambiar de mensaje, se limpia el texto y se enfoca el campo.
    useEffect(() => {
        setText("");
        inputRef.current?.focus();
    }, [message.id]);

    function send() {
        if (!text.trim() || sending) return;

        onSend(text.trim());
    }

    return (
        <div className="multi-chat-panel__reply">
            <div className="multi-chat-panel__reply-quote">
                <CornerUpLeft size={14} />

                <PlatformBadge platform={message.platform} />

                <span>
                    {t("replyBar.replyingTo")} <strong>{message.user.displayName}</strong>
                    {quoted && <>: {quoted}</>}
                </span>

                <button
                    type="button"
                    aria-label={t("replyBar.cancelReply")}
                    title={t("replyBar.cancelEsc")}
                    onClick={onCancel}
                    disabled={sending}
                >
                    <X size={14} />
                </button>
            </div>

            <form
                className="multi-chat-panel__reply-form"
                onSubmit={event => {
                    event.preventDefault();
                    send();
                }}
            >
                <input
                    ref={inputRef}
                    className="panel-input"
                    value={text}
                    maxLength={maxLength}
                    placeholder={
                        message.platform === Platform.YouTube
                            ? t("replyBar.youtubeHasNoRepliesItWill", { name: message.user.displayName.replace(/^@/, "") })
                            : t("replyBar.writeYourReply")
                    }
                    disabled={sending}
                    onChange={event => setText(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === "Escape") onCancel();
                    }}
                />

                <button
                    type="submit"
                    className="panel-button panel-button--primary"
                    disabled={sending || !text.trim()}
                >
                    <StableLabel
                        icon={<SendHorizontal size={14} />}
                        options={[t("replyBar.reply"), t("replyBar.sending")]}
                        current={sending ? 1 : 0}
                    />
                </button>
            </form>
        </div>
    );
}
