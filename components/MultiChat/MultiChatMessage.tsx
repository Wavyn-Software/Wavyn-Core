// components/MultiChat/MultiChatMessage.tsx

import { motion } from "framer-motion";
import { AlertTriangle, Ban, Clock, CornerUpLeft, type LucideIcon, Pin, Trash2 } from "lucide-react";
import { memo, type ReactNode } from "react";

import { t } from "../../i18n";
import { CHAT_EVENT_ICONS } from "../../lib/chat/chatEvents";
import PlatformBadge from "./PlatformBadge";
import SourceLogo from "./SourceLogo";

import { canModerate, type ModerationAction } from "../../lib/chat/moderation";
import { hasVisibleContent } from "../../lib/chat/fragments";
import { canPin } from "../../lib/chat/pin";

import type { ChatMessage } from "../../shared/ChatMessage";

import { getAuthorColor } from "../../lib/colors";

const PANEL_BACKGROUND = "#0f141c";

/** Un moderador no puede actuar sobre el dueño del canal ni sobre otros moderadores. */
export const isProtected = ({ isBroadcaster, isModerator }: ChatMessage, isOwner: boolean): boolean =>
    Boolean(isBroadcaster || (isModerator && !isOwner));

const openInNewWindow = (url: string) => void window.open(url, "_blank", "noopener,noreferrer");

const ACTIONS: { action: ModerationAction; icon: LucideIcon; label: string; userAction: boolean }[] = [
    {
        action: "ban",
        icon: Ban,
        get label() {
            return t("multiChatMessage.ban");
        },
        userAction: true
    },
    {
        action: "timeout",
        icon: Clock,
        get label() {
            return t("multiChatMessage.timeOut");
        },
        userAction: true
    },
    {
        action: "warn",
        icon: AlertTriangle,
        get label() {
            return t("multiChatMessage.warn");
        },
        userAction: true
    },
    {
        action: "deleteMessage",
        icon: Trash2,
        get label() {
            return t("multiChatMessage.deleteMessageFrom");
        },
        userAction: false
    }
];

export const MESSAGE_ANIMATION = {
    layout: "position" as const,
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: {
        opacity: { duration: 0.15 },
        y: { duration: 0.2, ease: "easeOut" as const },
        layout: { duration: 0.22, ease: "easeOut" as const }
    }
};

interface Props {
    message: ChatMessage;
    /** Con la cuenta del dueño del canal, no con la de un moderador (Wavyn - APP siempre). */
    isOwner?: boolean;
    /** El mensaje es de la propia cuenta: se puede borrar siempre. */
    isSelf?: boolean;
    tooltip: (text: string) => object;
    onModerate: (action: ModerationAction, message: ChatMessage) => void;
    /** Fijar el mensaje en el chat (solo en las plataformas que lo permiten). */
    onPin?: (message: ChatMessage) => void;
    /** Responder al mensaje. */
    onReply?: (message: ChatMessage) => void;
    /** Ver la ficha de su autor. */
    onOpenUser: (message: ChatMessage) => void;
    /** Abre un enlace del mensaje; por defecto, en una ventana nueva. */
    onOpenLink?: (url: string) => void;
    onMouseEnter: (messageId: string) => void;
    onMouseLeave: (messageId: string) => void;
    /** Lo que la app añade debajo del mensaje (p. ej. los botones de un canje en Wavyn - APP). */
    renderExtra?: (message: ChatMessage) => ReactNode;
}

/**
 * Mensaje del chat. Con `memo`: en un chat rápido solo se dibujan los mensajes nuevos, no los 300 (las funciones que recibe
 * no deben cambiar entre renders).
 */
function MultiChatMessage({
    message,
    isOwner = true,
    isSelf = false,
    tooltip,
    onModerate,
    onPin,
    onReply,
    onOpenUser,
    onOpenLink = openInNewWindow,
    onMouseEnter,
    onMouseLeave,
    renderExtra
}: Readonly<Props>) {
    const name = message.user.displayName;

    const { event } = message;
    // Mismos iconos que en el feed y las alertas de Wavyn - APP (lib/chat/chatEvents.ts).
    const EventIcon = event ? CHAT_EVENT_ICONS[event.kind] : null;

    // Un aviso sin mensaje del usuario (una raid, una suscripción sin texto) es solo la línea del aviso.
    const showMessage = (!message.system && !event) || hasVisibleContent(message.fragments);

    const authorStyle = { color: getAuthorColor(message.user.color ?? "#000000", PANEL_BACKGROUND) };

    /** El nombre del autor: abre su ficha, si se sabe quién es. */
    const author = (text: string) =>
        message.user.id ? (
            <button
                type="button"
                className="multi-chat-panel__author-name"
                style={authorStyle}
                {...tooltip(t("multiChatMessage.viewSCard", { name }))}
                onClick={() => onOpenUser(message)}
            >
                {text}
            </button>
        ) : (
            <strong
                className="multi-chat-panel__author-name"
                style={authorStyle}
            >
                {text}
            </strong>
        );

    /** El texto del aviso. Sin mensaje debajo, el nombre del autor es el que se puede pulsar. */
    function eventText(text: string) {
        const at = showMessage || !name ? -1 : text.indexOf(name);

        if (at === -1) return text;

        return (
            <>
                {text.slice(0, at)}
                {author(name)}
                {text.slice(at + name.length)}
            </>
        );
    }

    // Los avisos con mensaje del usuario (un canje con texto, una renovación, KICKs...) se pueden moderar como un mensaje:
    // banear, timeout, advertir y eliminar (lo quita también de los overlays). No se pueden responder ni fijar.
    const actions = ACTIONS.filter(({ action, userAction }) => {
        if (message.system && (!showMessage || (userAction && !message.user.id))) return false;

        // Los propios se pueden borrar siempre.
        const allowed = !isProtected(message, isOwner) || (!userAction && (isOwner || isSelf));

        return allowed && canModerate(message.platform, action);
    });

    return (
        <motion.div
            {...MESSAGE_ANIMATION}
            className={`multi-chat-panel__message ${event ? `multi-chat-panel__message--event multi-chat-panel__message--${event.kind}` : ""} ${showMessage ? "" : "multi-chat-panel__message--notice"}`}
            onMouseEnter={() => onMouseEnter(message.id)}
            onMouseLeave={() => onMouseLeave(message.id)}
        >
            <div className="multi-chat-panel__message-content">
                {event && EventIcon && (
                    <div className="multi-chat-panel__event">
                        <EventIcon size={14} />

                        {message.system && <PlatformBadge platform={message.platform} />}

                        <span className="multi-chat-panel__event-text">{eventText(event.text)}</span>
                    </div>
                )}

                {showMessage && (
                    <>
                        <div className="multi-chat-panel__author">
                            <div className="multi-chat-panel__message-moderation">
                                {actions.map(({ action, icon: Icon, label }) => (
                                    <button
                                        key={action}
                                        className="multi-chat-panel__message-moderation-button"
                                        type="button"
                                        {...tooltip(`${label} ${name}`)}
                                        onClick={() => onModerate(action, message)}
                                    >
                                        <Icon size={15} />
                                    </button>
                                ))}

                                {onReply && !message.system && (
                                    <button
                                        className="multi-chat-panel__message-moderation-button"
                                        type="button"
                                        {...tooltip(t("multiChatMessage.replyTo", { name }))}
                                        onClick={() => onReply(message)}
                                    >
                                        <CornerUpLeft size={15} />
                                    </button>
                                )}

                                {onPin && !message.system && canPin(message.platform) && (
                                    <button
                                        className="multi-chat-panel__message-moderation-button"
                                        type="button"
                                        {...tooltip(t("multiChatMessage.pinMessageFrom", { name }))}
                                        onClick={() => onPin(message)}
                                    >
                                        <Pin size={15} />
                                    </button>
                                )}
                            </div>

                            {/* En los avisos el icono de la plataforma ya está en la línea del aviso. */}
                            {!message.system && <PlatformBadge platform={message.platform} />}

                            {message.source && (
                                <span
                                    {...tooltip(
                                        t("multiChatMessage.sharedChatMessageFromSChannel", {
                                            displayName: message.source.displayName
                                        })
                                    )}
                                >
                                    <SourceLogo
                                        platform={message.platform}
                                        source={message.source}
                                    />
                                </span>
                            )}

                            <div className="multi-chat-panel__separator" />

                            {message.badges?.map(badge =>
                                badge.imageUrl ? (
                                    <img
                                        key={badge.id}
                                        src={badge.imageUrl}
                                        alt=""
                                        className="multi-chat-panel__badge"
                                    />
                                ) : null
                            )}

                            {author(`${name}:`)}
                        </div>

                        <div className="multi-chat-panel__message-text">
                            {message.fragments?.map((fragment, index) => {
                                const key = `${fragment.id}-${index}`;

                                switch (fragment.type) {
                                    case "text":
                                        return (
                                            <span
                                                key={key}
                                                className="multi-chat-panel__fragment"
                                            >
                                                {fragment.text}
                                            </span>
                                        );

                                    // El @usuario de una respuesta o mención de Twitch
                                    case "mention":
                                        return (
                                            <span
                                                key={key}
                                                className="multi-chat-panel__fragment multi-chat-panel__fragment--mention"
                                            >
                                                {fragment.text}
                                            </span>
                                        );

                                    case "emote":
                                        return (
                                            <img
                                                key={key}
                                                className="multi-chat-panel__fragment multi-chat-panel__fragment--emote"
                                                src={fragment.imageUrl}
                                                alt={fragment.text}
                                                title={fragment.text}
                                            />
                                        );

                                    case "link":
                                        return (
                                            // No un botón: no se parte entre líneas, y uno largo empezaría en otra
                                            <a
                                                key={key}
                                                href={fragment.url ?? fragment.text}
                                                className="multi-chat-panel__fragment multi-chat-panel__fragment--link"
                                                onClick={event => {
                                                    event.preventDefault();
                                                    onOpenLink(fragment.url ?? fragment.text);
                                                }}
                                            >
                                                {fragment.text}
                                            </a>
                                        );

                                    default:
                                        return null;
                                }
                            })}
                        </div>
                    </>
                )}

                {renderExtra?.(message)}
            </div>
        </motion.div>
    );
}

export default memo(MultiChatMessage);
