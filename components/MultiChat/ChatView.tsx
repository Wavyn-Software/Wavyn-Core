// components/MultiChat/ChatView.tsx

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Check, MessageSquareText, Pause, Pin, PinOff, X } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";

import type useChatScrollPause from "../../hooks/useChatScrollPause";
import { formatDate, t } from "../../i18n";
import useStableCallback from "../../hooks/useStableCallback";
import useTooltip from "../../hooks/useTooltip";
import type { Chatter } from "../../lib/chat/chatSuggestions";
import { canModerate } from "../../lib/chat/moderation";
import type { UserMessage } from "../../lib/chat/userCard";
import type { AutoModMessage } from "../../shared/AutoModMessage";
import type { ChannelCommand } from "../../shared/ChannelCommand";
import type { ChatMessage } from "../../shared/ChatMessage";
import { type Platform, Platform as Platforms } from "../../shared/Platform";
import ChatComposer, { type ChatComposerProps } from "./ChatComposer";
import CommandReply, { type CommandReplyEntry } from "./CommandReply";
import { PinModal, ReasonModal, TimeoutModal } from "./ModerationModals";
import MultiChatMessage, { isProtected } from "./MultiChatMessage";
import PlatformBadge from "./PlatformBadge";
import ReplyBar from "./ReplyBar";
import UserCard from "./UserCard";
import {
    type ModerationRequest,
    useAutoModDecision,
    useChatModeration,
    useChatReply,
    type usePinnedMessage
} from "./useMultiChatActions";
import useUserCard, { type UserCardInfo } from "./useUserCard";
import type { Sanction } from "../../lib/chat/userCard";

function PausedStatus({
    reason,
    countdown,
    animationKey
}: Readonly<{ reason: string | null; countdown: number; animationKey: number }>) {
    if (reason === "temporary_cursor") {
        return (
            <>
                <span className="multi-chat-panel__cursor-count">
                    <svg
                        key={animationKey}
                        className="multi-chat-panel__cursor-count-ring"
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                    >
                        <circle
                            className="multi-chat-panel__cursor-count-ring-bg"
                            cx="10"
                            cy="10"
                            r="8"
                        />
                        <circle
                            className="multi-chat-panel__cursor-count-ring-progress"
                            cx="10"
                            cy="10"
                            r="8"
                        />
                    </svg>

                    <span className="multi-chat-panel__cursor-count-value">{countdown}</span>
                </span>

                <span className="multi-chat-panel__scroll-paused-label">{t("chatView.chatPausedByTheMousePointer")}</span>
            </>
        );
    }

    if (reason === "scroll" || reason === "cursor") {
        return (
            <>
                <Pause
                    size={12}
                    fill="#a5b0c2"
                />

                <span className="multi-chat-panel__scroll-paused-label">
                    {reason === "scroll" ? t("chatView.chatPausedByScrolling") : t("chatView.chatPausedByTheMousePointer")}
                </span>
            </>
        );
    }

    return null;
}

/** Las respuestas a comandos que se guardan en el chat. */
const MAX_COMMAND_REPLIES = 20;

const NO_COMMANDS: readonly ChannelCommand[] = [];
const alwaysOwner = () => true;
const neverSelf = () => false;
const openInNewWindow = (url: string) => void window.open(url, "_blank", "noopener");

/** Lo que cada app pasa al campo para escribir: cómo envía los mensajes y los comandos. */
export type ChatViewComposer = Omit<ChatComposerProps, "isAvailable" | "chatters" | "onCommandResult" | "onPin">;

/** Las llamadas de cada app a su servidor. */
export interface ChatViewActions {
    reply: (message: ChatMessage, text: string) => Promise<void>;
    moderate: (platform: Platform, request: ModerationRequest) => Promise<void>;
    decideAutoMod: (message: AutoModMessage, decision: "ALLOW" | "DENY") => Promise<void>;
    /** Borra un aviso en su plataforma, si es un mensaje real de su chat. */
    deleteNotice?: (message: ChatMessage) => Promise<void>;
    loadUserInfo: (message: ChatMessage) => Promise<UserCardInfo>;
    /** Las sanciones del usuario, si se piden aparte de sus datos. */
    loadUserSanctions?: (message: ChatMessage) => Promise<Sanction[]>;
}

interface Props {
    /** Los mensajes del chat, del más antiguo al más reciente. */
    messages: readonly ChatMessage[];
    /** Los mensajes de Twitch retenidos por AutoMod. */
    heldMessages: readonly AutoModMessage[];
    /** El chat: de dónde llegan los mensajes (`useChatScrollPause` con los mensajes y los retenidos). */
    scroll: ReturnType<typeof useChatScrollPause>;
    /** El mensaje fijado de Twitch (`usePinnedMessage`). */
    pin: ReturnType<typeof usePinnedMessage>;
    remove: (messageId: string) => void;
    removeByUserId: (platform: Platform, userId: string) => void;
    /** Un mensaje retenido por AutoMod ya aprobado o rechazado. */
    resolveHeld: (messageId: string) => void;

    /** Los comandos que otros han hecho en el canal, desde Wavyn - Moderation: se ven como los propios, con quién ha sido. */
    remoteCommands?: readonly ChannelCommand[];

    /** Con la cuenta de la plataforma conectada: se puede escribir y responder. */
    canReply: (platform: Platform) => boolean;
    /** Con la cuenta de Twitch conectada: se puede fijar. */
    canPin: boolean;
    /** Si es el canal propio (se puede moderar a sus moderadores). Sin ella, siempre. */
    isOwner?: (platform: Platform) => boolean;
    /** Si el mensaje es de la propia cuenta (se puede borrar siempre). */
    isSelf?: (message: ChatMessage) => boolean;

    actions: ChatViewActions;
    /** Sus últimos mensajes, si los tiene la app (sin ella, los da `loadUserInfo`). */
    userMessages?: (platform: Platform, userId: string) => UserMessage[];
    /** Lo que se ofrece si a la cuenta le falta el permiso para saber si el usuario sigue el canal. */
    userReconnect?: ReactNode;
    composer: ChatViewComposer;

    /** Abre un enlace (de un mensaje, de un comando, de la ficha). */
    openLink?: (url: string) => void;
    /** Lo que va debajo de un mensaje (p. ej. aceptar o rechazar un canje). */
    renderExtra?: (message: ChatMessage) => ReactNode;
    /** Se ha borrado un mensaje desde aquí. */
    onDeleted?: (message: ChatMessage) => void;
    /** Por qué no hay ningún chat que leer. */
    emptyMessage?: string;
    /** Estilos del chat (p. ej. la tipografía elegida). */
    style?: CSSProperties;
}

/**
 * El chat del Multi Chat: el mensaje fijado, los mensajes con sus acciones de moderación, los retenidos por AutoMod, las
 * respuestas a los comandos, la ficha del usuario y el campo para escribir. Cada app dice de dónde llegan los mensajes y
 * cómo se hace cada acción.
 */
export default function ChatView({
    messages,
    heldMessages,
    scroll,
    pin,
    remove,
    removeByUserId,
    resolveHeld,
    remoteCommands = NO_COMMANDS,
    canReply,
    canPin,
    isOwner = alwaysOwner,
    isSelf = neverSelf,
    actions,
    userMessages,
    userReconnect,
    composer,
    openLink = openInNewWindow,
    renderExtra,
    onDeleted,
    emptyMessage,
    style
}: Readonly<Props>) {
    const tooltip = useTooltip();

    // Quienes han escrito en cada chat, el más reciente primero: se sugieren al escribir @ y en los comandos.
    const chatters = useMemo(() => {
        const found = new Map<string, Chatter>();
        for (let index = messages.length - 1; index >= 0; index--) {
            const { platform, user, system } = messages[index];
            const key = `${platform}-${user?.username?.toLowerCase()}`;
            if (system || !user?.username || found.has(key)) continue;
            found.set(key, { name: user.username, platform, avatar: user.profileImageUrl || undefined });
        }
        return [...found.values()];
    }, [messages]);

    // Las respuestas a los comandos del campo: solo se ven aquí, no en el chat del directo
    const [commandReplies, setCommandReplies] = useState<CommandReplyEntry[]>([]);

    // Los mensajes y las respuestas a los comandos, en orden
    const timeline = useMemo(
        () =>
            [
                ...messages.map(message => ({ kind: "message" as const, message, timestamp: message.timestamp })),
                ...[...commandReplies, ...remoteCommands].map(entry => ({
                    kind: "command" as const,
                    entry,
                    timestamp: entry.timestamp
                }))
            ].sort((a, b) => a.timestamp - b.timestamp),
        [messages, commandReplies, remoteCommands]
    );

    // La respuesta a un comando se ve al momento, al final del chat
    const lastReply = commandReplies.at(-1)?.id;
    useEffect(() => {
        if (lastReply) requestAnimationFrame(() => scroll.scrollToBottom(true));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al llegar una respuesta
    }, [lastReply]);

    const { replyTo, setReplyTo, replySending, sendReply } = useChatReply(actions.reply);
    const { resolvingAutoModId, resolveAutoModMessage } = useAutoModDecision(actions.decideAutoMod, resolveHeld);
    const { modal, modalLoading, handleModerate, confirmModal, closeModal } = useChatModeration({
        moderate: actions.moderate,
        remove,
        removeByUserId,
        onAction: () => tooltip.hide(),
        onDeleted,
        deleteNotice: actions.deleteNotice
    });
    const userCard = useUserCard({ loadInfo: actions.loadUserInfo, loadSanctions: actions.loadUserSanctions });

    // Las funciones de los mensajes no cambian: así solo se dibujan los nuevos.
    const anchor = useStableCallback(tooltip.anchor);
    const onModerate = useStableCallback(handleModerate);
    const onMouseEnter = useStableCallback(scroll.handleMessageMouseEnter);
    const onMouseLeave = useStableCallback(scroll.handleMessageMouseLeave);
    const onOpenLink = useStableCallback(openLink);
    const onReply = useStableCallback((message: ChatMessage) => {
        tooltip.hide();
        setReplyTo(message);
    });
    const onOpenUser = useStableCallback((message: ChatMessage) => {
        tooltip.hide();
        userCard.open(message);
    });
    const onPin = useStableCallback((message: ChatMessage) => {
        tooltip.hide();
        pin.setPinModal({ message });
    });

    /** Lo que se puede hacer con el autor de un mensaje. */
    const getUserActions = (message: ChatMessage) =>
        message.user.id && !isProtected(message, isOwner(message.platform))
            ? (["warn", "timeout", "ban"] as const).filter(action => canModerate(message.platform, action))
            : [];

    return (
        <>
            {pin.pinned && (
                <div
                    className="multi-chat-panel__pinned"
                    role="status"
                >
                    <Pin size={15} />

                    <div className="multi-chat-panel__pinned-content">
                        <span>
                            <strong>{pin.pinned.senderName}:</strong> {pin.pinned.text}
                        </span>

                        <small>
                            {pin.pinned.endsAt
                                ? t("chatView.pinnedUntil", {
                                      time: formatDate(new Date(pin.pinned.endsAt), { hour: "2-digit", minute: "2-digit" })
                                  })
                                : t("chatView.pinnedUntilEnd")}
                        </small>
                    </div>

                    <button
                        type="button"
                        onClick={() => void pin.unpin()}
                    >
                        <PinOff size={13} />
                        {t("chatView.unpin")}
                    </button>
                </div>
            )}

            <div
                className="multi-chat-panel__chat-wrapper"
                style={style}
            >
                <div
                    ref={scroll.chatRef}
                    className="multi-chat-panel__chat"
                    onScroll={scroll.handleChatScroll}
                >
                    {timeline.length === 0 && heldMessages.length === 0 && (
                        <div className="multi-chat-panel__empty">
                            <MessageSquareText size={28} />
                            <strong>{emptyMessage ? t("chatView.noChats") : t("chatView.waitingForMessages")}</strong>
                            <span>{emptyMessage ?? t("chatView.messagesFromTheActivePlatformsWill")}</span>
                        </div>
                    )}

                    <AnimatePresence initial={false}>
                        {timeline.map(item =>
                            item.kind === "command" ? (
                                <CommandReply
                                    key={item.entry.id}
                                    entry={item.entry}
                                    onOpenLink={openLink}
                                />
                            ) : (
                                <MultiChatMessage
                                    key={item.message.id}
                                    message={item.message}
                                    isOwner={isOwner(item.message.platform)}
                                    isSelf={isSelf(item.message)}
                                    tooltip={anchor}
                                    onModerate={onModerate}
                                    onReply={canReply(item.message.platform) ? onReply : undefined}
                                    onOpenUser={onOpenUser}
                                    onPin={canPin ? onPin : undefined}
                                    onOpenLink={onOpenLink}
                                    onMouseEnter={onMouseEnter}
                                    onMouseLeave={onMouseLeave}
                                    renderExtra={renderExtra}
                                />
                            )
                        )}

                        {heldMessages.map(message => (
                            <motion.div
                                key={`automod-${message.id}`}
                                layout="position"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                className="multi-chat-panel__message multi-chat-panel__message--automod"
                            >
                                <div className="multi-chat-panel__message-content">
                                    <div className="multi-chat-panel__author">
                                        <PlatformBadge platform={Platforms.Twitch} />
                                        <strong className="multi-chat-panel__author-name">{message.user.displayName}:</strong>
                                        <span className="multi-chat-panel__automod-label">{t("chatView.heldByAutoMod")}</span>
                                    </div>

                                    <div className="multi-chat-panel__message-text">{message.message}</div>

                                    <div className="multi-chat-panel__automod-actions">
                                        <button
                                            type="button"
                                            onClick={() => void resolveAutoModMessage(message, "ALLOW")}
                                            disabled={resolvingAutoModId !== null}
                                        >
                                            <Check size={14} /> {t("chatView.approve")}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => void resolveAutoModMessage(message, "DENY")}
                                            disabled={resolvingAutoModId !== null}
                                        >
                                            <X size={14} /> {t("chatView.deny")}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {scroll.chatPaused && (
                    <button
                        type="button"
                        className="multi-chat-panel__scroll-paused"
                        onClick={() => scroll.scrollToBottom(true)}
                    >
                        <span className="multi-chat-panel__scroll-paused-status">
                            <PausedStatus
                                reason={scroll.pausedReason}
                                countdown={scroll.cursorCountdown}
                                animationKey={scroll.cursorAnimationKey}
                            />

                            {scroll.hasNewMessages && (
                                <span className="multi-chat-panel__scroll-paused-count">
                                    {t("chatView.newMessages", { count: scroll.newMessagesCount })}
                                </span>
                            )}
                        </span>

                        <span className="multi-chat-panel__scroll-paused-hover">
                            <ArrowDown size={12} />
                            <span>{t("chatView.scrollToTheEndOfThe")}</span>
                        </span>
                    </button>
                )}
            </div>

            {userCard.message && (
                <UserCard
                    message={userCard.message}
                    info={userCard.info}
                    sanctions={userCard.sanctions}
                    messages={
                        userMessages ? userMessages(userCard.message.platform, userCard.message.user.id) : userCard.messages
                    }
                    messagesLoading={!userMessages && userCard.loading}
                    reconnect={userReconnect}
                    actions={getUserActions(userCard.message)}
                    onAction={action => {
                        if (!userCard.message) return;

                        handleModerate(action, userCard.message);
                        userCard.close();
                    }}
                    onOpenLink={openLink}
                    onClose={userCard.close}
                />
            )}

            {modal && (modal.action === "ban" || modal.action === "warn") && (
                <ReasonModal
                    kind={modal.action}
                    message={modal.message}
                    loading={modalLoading}
                    onClose={closeModal}
                    onConfirm={reason => void confirmModal(reason)}
                />
            )}

            {modal?.action === "timeout" && (
                <TimeoutModal
                    message={modal.message}
                    loading={modalLoading}
                    onClose={closeModal}
                    onConfirm={seconds => void confirmModal(seconds)}
                />
            )}

            {replyTo ? (
                <ReplyBar
                    message={replyTo}
                    sending={replySending}
                    onSend={text => void sendReply(text)}
                    onCancel={() => setReplyTo(null)}
                />
            ) : (
                <ChatComposer
                    {...composer}
                    isAvailable={canReply}
                    chatters={chatters}
                    onCommandResult={(command, results) =>
                        setCommandReplies(current => [
                            ...current.slice(-(MAX_COMMAND_REPLIES - 1)),
                            { id: `command-${Date.now()}`, timestamp: Date.now(), command, results }
                        ])
                    }
                    onPin={
                        canPin
                            ? text => {
                                  tooltip.hide();
                                  pin.setPinModal({ text });
                              }
                            : undefined
                    }
                />
            )}

            {pin.pinModal && (
                <PinModal
                    message={pin.pinModal.message}
                    initialText={pin.pinModal.text}
                    loading={pin.pinLoading}
                    onClose={() => pin.setPinModal(null)}
                    onConfirm={(durationSeconds, text) => void pin.confirmPin(durationSeconds, text)}
                />
            )}

            {tooltip.portal}
        </>
    );
}
