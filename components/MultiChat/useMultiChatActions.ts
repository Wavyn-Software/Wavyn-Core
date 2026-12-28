// components/MultiChat/useMultiChatActions.ts

import { useCallback, useEffect, useRef, useState } from "react";

import { t } from "../../i18n";
import type { ModerationAction } from "../../lib/chat/moderation";
import type { PinnedMessage } from "../../lib/chat/pin";
import type { AutoModMessage } from "../../shared/AutoModMessage";
import type { ChatMessage } from "../../shared/ChatMessage";
import { PLATFORM_LABELS, type Platform } from "../../shared/Platform";
import { useToast } from "../../toast/ToastContext";

/*
 * Acciones del Multi Chat, separadas por responsabilidad. Todas avisan con un toast cuando la acción falla. Cada app
 * pasa sus llamadas a su servidor (con su cuenta, o en el canal que se está viendo).
 */

function errorMessage(error: unknown, fallback: string) {
    return error instanceof Error ? error.message : fallback;
}

/** La última versión de una función, sin que cambie de identidad: las llamadas de las apps son nuevas en cada render. */
function useLatest<T>(value: T) {
    const ref = useRef(value);
    ref.current = value;

    return ref;
}

/** Lo que una acción de moderación envía a la plataforma. */
export type ModerationRequest =
    | { action: "ban"; userId: string; reason?: string }
    | { action: "timeout"; userId: string; duration: number; reason?: string }
    | { action: "warn"; userId: string; reason: string }
    | { action: "deleteMessage"; messageId: string };

export interface PinActions {
    /** El mensaje fijado del chat de Twitch, o null. */
    get: () => Promise<PinnedMessage | null>;
    /** Fija un mensaje del chat (`messageId`) o envía uno nuevo (`text`) y lo fija; sin duración, hasta el final del directo. */
    pin: (message: { messageId: string } | { text: string }, durationSeconds: number | null) => Promise<void>;
    unpin: (messageId: string) => Promise<void>;
}

/**
 * Mensaje fijado del chat de Twitch. Con `key` null no se puede fijar; si cambia (otro canal), se vuelve a leer.
 * `pinModal.message` = fijar un mensaje del chat; sin mensaje = escribir uno nuevo que se envía y se fija.
 */
export function usePinnedMessage(key: string | null, actions: PinActions) {
    const toast = useToast();
    const latest = useLatest(actions);

    const [pinModal, setPinModal] = useState<{ message?: ChatMessage; text?: string } | null>(null);
    const [pinLoading, setPinLoading] = useState(false);
    const [pinned, setPinned] = useState<PinnedMessage | null>(null);

    const refreshPinned = useCallback(async () => {
        if (key === null) return;

        try {
            setPinned(await latest.current.get());
        } catch (error) {
            // No es crítico: solo deja de mostrarse el aviso.
            setPinned(null);
            console.warn("[MultiChat] No se pudo obtener el mensaje fijado:", error);
        }
    }, [key, latest]);

    useEffect(() => {
        void refreshPinned();

        return () => setPinned(null);
    }, [refreshPinned]);

    // Al caducar el mensaje fijado, se vuelve a consultar.
    useEffect(() => {
        if (!pinned?.endsAt) return;

        const remaining = new Date(pinned.endsAt).getTime() - Date.now();
        const timer = window.setTimeout(() => void refreshPinned(), Math.max(0, remaining) + 1000);

        return () => window.clearTimeout(timer);
    }, [pinned, refreshPinned]);

    async function confirmPin(durationSeconds: number | null, text?: string) {
        if (!pinModal || pinLoading || key === null) return;

        setPinLoading(true);

        try {
            await latest.current.pin(
                pinModal.message ? { messageId: pinModal.message.id } : { text: text ?? "" },
                durationSeconds
            );

            toast.success({
                title: t("multiChatActions.messagePinned"),
                message: t("multiChatActions.theMessageHasBeenPinnedIn"),
                duration: 3000
            });

            setPinModal(null);

            await refreshPinned();
        } catch (error) {
            console.error("[MultiChat] Error fijando el mensaje:", error);

            toast.error({
                title: t("multiChatActions.couldntPinTheMessage"),
                message: errorMessage(error, t("multiChatActions.errorPinningTheMessage"))
            });
        } finally {
            setPinLoading(false);
        }
    }

    async function unpin() {
        if (!pinned || key === null) return;

        try {
            await latest.current.unpin(pinned.messageId);

            setPinned(null);
        } catch (error) {
            console.error("[MultiChat] Error desfijando el mensaje:", error);

            toast.error({
                title: t("multiChatActions.couldntUnpinTheMessage"),
                message: errorMessage(error, t("multiChatActions.errorUnpinningTheMessage"))
            });
        }
    }

    return { pinned, pinModal, setPinModal, pinLoading, confirmPin, unpin };
}

/** Responder a un mensaje del chat. */
export function useChatReply(reply: (message: ChatMessage, text: string) => Promise<void>) {
    const toast = useToast();

    const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
    const [replySending, setReplySending] = useState(false);

    async function sendReply(text: string) {
        if (!replyTo || replySending) return;

        setReplySending(true);

        try {
            await reply(replyTo, text);

            setReplyTo(null);
        } catch (error) {
            console.error("[MultiChat] Error respondiendo al mensaje:", error);

            toast.error({
                title: t("multiChatActions.couldntSendTheReply"),
                message: errorMessage(error, t("multiChatActions.errorReplying"))
            });
        } finally {
            setReplySending(false);
        }
    }

    return { replyTo, setReplyTo, replySending, sendReply };
}

/** Aprobar o rechazar los mensajes de Twitch retenidos por AutoMod. */
export function useAutoModDecision(
    decide: (message: AutoModMessage, decision: "ALLOW" | "DENY") => Promise<void>,
    onResolved: (messageId: string) => void
) {
    const toast = useToast();

    const [resolvingAutoModId, setResolvingAutoModId] = useState<string | null>(null);

    async function resolveAutoModMessage(message: AutoModMessage, decision: "ALLOW" | "DENY") {
        if (resolvingAutoModId) return;

        setResolvingAutoModId(message.id);

        try {
            await decide(message, decision);

            onResolved(message.id);
        } catch (error) {
            console.error("[MultiChat] Error resolviendo mensaje de AutoMod:", error);

            toast.error({
                title:
                    decision === "ALLOW"
                        ? t("multiChatActions.couldntApproveTheMessage")
                        : t("multiChatActions.couldntDenyTheMessage"),
                message: errorMessage(error, t("multiChatActions.automodError"))
            });
        } finally {
            setResolvingAutoModId(null);
        }
    }

    return { resolvingAutoModId, resolveAutoModMessage };
}

type ModalAction = Exclude<ModerationAction, "deleteMessage">;

interface ModerationOptions {
    /** Envía la acción a la plataforma del mensaje (cada app, con su cuenta o en su canal). */
    moderate(platform: Platform, request: ModerationRequest): Promise<void>;
    remove(messageId: string): void;
    removeByUserId(platform: Platform, userId: string): void;
    /** Se llama antes de abrir un modal o borrar (p. ej. para ocultar el tooltip). */
    onAction?(): void;
    /** Un mensaje borrado en su plataforma (ya se ha quitado del chat). */
    onDeleted?(message: ChatMessage): void;
    /**
     * Borra un aviso (canje, renovación...) en su plataforma, si es un mensaje real de su chat. Sin ella, los avisos
     * solo se quitan del chat de la app.
     */
    deleteNotice?(message: ChatMessage): Promise<void>;
}

/**
 * Moderación de mensajes: borrar directamente o, para timeout/ban/aviso,
 * pedir los datos en un modal.
 */
export function useChatModeration({ moderate, remove, removeByUserId, onAction, onDeleted, deleteNotice }: ModerationOptions) {
    const toast = useToast();

    const [modal, setModal] = useState<{ action: ModalAction; message: ChatMessage } | null>(null);
    const [modalLoading, setModalLoading] = useState(false);

    async function deleteMessage(message: ChatMessage) {
        // Los avisos no son mensajes del chat: se quitan del de la app (y, si lo son en su plataforma, también allí).
        if (message.system) {
            await deleteNotice?.(message).catch((error: unknown) =>
                console.warn("[MultiChat] No se pudo borrar el aviso en su plataforma:", error)
            );

            remove(message.id);
            return;
        }

        try {
            await moderate(message.platform, { action: "deleteMessage", messageId: message.id });

            // Kick no avisa de los mensajes borrados y YouTube tarda: se quita ya.
            remove(message.id);
            onDeleted?.(message);
        } catch (error) {
            console.error("[MultiChat] Error eliminando mensaje:", error);

            toast.error({
                title: t("multiChatActions.couldntDeleteTheMessage"),
                message: errorMessage(
                    error,
                    t("multiChatActions.couldntDeleteTheMessage2", { value: PLATFORM_LABELS[message.platform] })
                )
            });
        }
    }

    function handleModerate(action: ModerationAction, message: ChatMessage) {
        onAction?.();

        if (action === "deleteMessage") {
            void deleteMessage(message);
            return;
        }

        setModal({ action, message });
    }

    async function confirmModal(value: string | number) {
        if (!modal || modalLoading) return;

        const { action, message } = modal;
        const { platform } = message;
        const userId = message.user.id;

        setModalLoading(true);

        try {
            if (action === "timeout") {
                await moderate(platform, { action, userId, duration: Number(value) });
            } else if (action === "warn") {
                await moderate(platform, { action, userId, reason: String(value) });
            } else {
                await moderate(platform, { action, userId, reason: String(value) || undefined });
            }

            // Advertir no borra nada en la plataforma: el mensaje se queda y se confirma con un aviso.
            if (action === "warn") {
                toast.success({
                    title: t("multiChatActions.warningSent"),
                    message: t("multiChatActions.hasReceivedTheWarning", { displayName: message.user.displayName })
                });
            } else {
                removeByUserId(platform, userId);
            }

            setModal(null);
        } catch (error) {
            console.error(`[MultiChat] Error aplicando ${action}:`, error);

            toast.error({
                title: t("pollsSection.theActionCouldNotBeCompleted"),
                message: errorMessage(error, t("multiChatActions.moderationError"))
            });
        } finally {
            setModalLoading(false);
        }
    }

    const closeModal = () => setModal(null);

    return { modal, modalLoading, handleModerate, confirmModal, closeModal };
}
