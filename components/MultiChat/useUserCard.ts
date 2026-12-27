// components/MultiChat/useUserCard.ts

import { useCallback, useEffect, useRef, useState } from "react";

import type { Sanction, UserMessage, ViewerInfo } from "../../lib/chat/userCard";
import type { ChatMessage } from "../../shared/ChatMessage";

/** Lo que se sabe del usuario; las sanciones y los mensajes, si la app los da con sus datos. */
export type UserCardInfo = ViewerInfo & { sanctions?: Sanction[]; messages?: UserMessage[] };

interface Loaders {
    /** Los datos del usuario en el canal (cada app, a su servidor). Si falla, la ficha se ve sin ellos. */
    loadInfo: (message: ChatMessage) => Promise<UserCardInfo>;
    /** Sus sanciones, si se piden aparte: si falla una parte, la otra se ve igual. */
    loadSanctions?: (message: ChatMessage) => Promise<Sanction[]>;
}

/**
 * La ficha del usuario que se ha pulsado en el chat: sus datos y sus sanciones se piden al abrirla. Con `null` en una
 * carga, aún no ha llegado.
 */
export default function useUserCard(loaders: Loaders) {
    const [message, setMessage] = useState<ChatMessage | null>(null);
    const [info, setInfo] = useState<UserCardInfo | null>(null);
    const [sanctions, setSanctions] = useState<Sanction[] | null>(null);

    // Las cargas son nuevas en cada render: se usa la última, solo al abrir la ficha.
    const latest = useRef(loaders);
    latest.current = loaders;

    useEffect(() => {
        setInfo(null);
        setSanctions(null);

        if (!message) return;

        const { loadInfo, loadSanctions } = latest.current;
        let active = true;

        void loadInfo(message)
            .catch((error: unknown): UserCardInfo => {
                console.warn("[MultiChat] No se pudieron cargar los datos del usuario:", error);

                return loadSanctions ? {} : { sanctions: [], messages: [] };
            })
            .then(result => active && setInfo(result));

        void loadSanctions?.(message)
            .catch((error: unknown) => {
                console.warn("[MultiChat] No se pudieron cargar las sanciones del usuario:", error);

                return [];
            })
            .then(result => active && setSanctions(result));

        return () => {
            active = false;
        };
    }, [message]);

    return {
        message,
        info,
        sanctions: latest.current.loadSanctions ? sanctions : (info?.sanctions ?? null),
        /** Los últimos mensajes del usuario, si la app los da con sus datos. */
        messages: info?.messages ?? [],
        /** Aún no han llegado los datos (ni, con ellos, sus mensajes). */
        loading: info === null,
        open: setMessage,
        close: useCallback(() => setMessage(null), [])
    };
}
