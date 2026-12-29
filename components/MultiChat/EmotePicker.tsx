// components/MultiChat/EmotePicker.tsx

import { Lock, Smile } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import useTranslation from "../../i18n/useTranslation";
import { type ChatEmote, type ChatEmoteGroup, filterEmotes } from "../../lib/chat/emotes";
import { PLATFORM_LABELS } from "../../shared/Platform";

interface Props {
    /** Los emotes de los chats elegidos; se piden al abrir el selector y si cambian los chats (`chats`). */
    load: () => Promise<ChatEmoteGroup[]>;
    /** Los chats elegidos, para volver a pedirlos. */
    chats: string;
    disabled?: boolean;
    onPick: (emote: ChatEmote, group: ChatEmoteGroup) => void;
}

/** El botón de los emotes del campo para escribir y su lista, con buscador. Se queda abierta para elegir varios. */
export default function EmotePicker({ load, chats, disabled = false, onPick }: Readonly<Props>) {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    /** Null mientras se cargan. */
    const [groups, setGroups] = useState<ChatEmoteGroup[] | null>(null);

    const rootRef = useRef<HTMLDivElement>(null);
    const latest = useRef(load);
    latest.current = load;

    useEffect(() => {
        if (!open) return;

        let active = true;
        setGroups(null);

        void latest
            .current()
            .catch((error: unknown): ChatEmoteGroup[] => {
                console.warn("[MultiChat] No se pudieron cargar los emotes:", error);

                return [];
            })
            .then(result => active && setGroups(result));

        return () => {
            active = false;
        };
    }, [open, chats]);

    useEffect(() => {
        if (!open) return;

        // Al pulsar fuera se cierra, salvo en el resto del campo para escribir
        const onPointerDown = (event: PointerEvent) => {
            const composer = rootRef.current?.closest("form") ?? rootRef.current;
            if (!composer?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);

        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    const found = useMemo(() => filterEmotes(groups ?? [], search), [groups, search]);

    const title = ({ source, scope, platform }: ChatEmoteGroup) => {
        const name = source === "7tv" ? "7TV" : platform ? PLATFORM_LABELS[platform] : "";
        // Los de 7TV de un canal que no son los mismos en los dos chats: se dice de cuál
        const label = source === "7tv" && platform ? `${name} · ${PLATFORM_LABELS[platform]}` : name;

        return t(scope === "channel" ? "emotePicker.fromTheChannel" : "emotePicker.forEveryone", { name: label });
    };

    const nameOf = ({ name, subscribersOnly }: ChatEmote) =>
        subscribersOnly ? t("emotePicker.subscribersOnly", { name }) : name;

    return (
        <div ref={rootRef}>
            <button
                type="button"
                className={`multi-chat-panel__composer-toggle multi-chat-panel__composer-pin${open ? " multi-chat-panel__composer-toggle--active" : ""}`}
                aria-label="Emotes"
                aria-expanded={open}
                title="Emotes"
                disabled={disabled}
                onClick={() => setOpen(current => !current)}
            >
                <Smile size={14} />
            </button>

            {open && !disabled && (
                <div
                    className="multi-chat-panel__emotes"
                    role="dialog"
                    aria-label="Emotes"
                >
                    <input
                        className="panel-input"
                        type="search"
                        value={search}
                        autoFocus
                        placeholder={t("emotePicker.search")}
                        aria-label={t("emotePicker.search")}
                        onChange={event => setSearch(event.target.value)}
                        onKeyDown={event => {
                            if (event.key !== "Enter") return;

                            // Enter elige el primero: no envía el mensaje
                            event.preventDefault();
                            const group = search.trim() ? found[0] : undefined;
                            if (group) onPick(group.emotes[0], group);
                        }}
                    />

                    <div className="multi-chat-panel__emotes-list">
                        {groups === null ? (
                            <p>{t("emotePicker.loading")}</p>
                        ) : found.length === 0 ? (
                            <p>{t(groups.length === 0 ? "emotePicker.none" : "emotePicker.noMatches")}</p>
                        ) : (
                            found.map(group => (
                                <section key={`${group.source}-${group.scope}-${group.platform ?? "all"}`}>
                                    <h3>{title(group)}</h3>

                                    <div className="multi-chat-panel__emotes-grid">
                                        {group.emotes.map(emote => (
                                            <button
                                                key={emote.id}
                                                type="button"
                                                title={nameOf(emote)}
                                                aria-label={nameOf(emote)}
                                                onClick={() => onPick(emote, group)}
                                            >
                                                <img
                                                    src={emote.imageUrl}
                                                    alt=""
                                                    loading="lazy"
                                                />
                                                {emote.subscribersOnly && <Lock size={10} />}
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
