// components/MultiChat/EmotePicker.tsx

import { Clock, LayoutGrid, Lock, Smile } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { siKick, siTwitch } from "simple-icons";

import useTranslation from "../../i18n/useTranslation";
import { type ChatEmote, type ChatEmoteGroup, filterEmotes } from "../../lib/chat/emotes";
import { addRecent, filterGroups, findRecent, mergeGroups, type PickedEmote, recentKey } from "../../lib/chat/emoteTabs";
import type { SendPlatform } from "../../lib/chat/send";
import { Platform, PLATFORM_LABELS } from "../../shared/Platform";
import SimpleIconComponent from "../Icons/SimpleIconComponent";
import WheelScroll from "../ui/WheelScroll";

type Tab = "recent" | "all" | `${"global" | "7tv" | "channel"}-${SendPlatform}`;

const PLATFORM_ICONS = { [Platform.Twitch]: siTwitch, [Platform.Kick]: siKick };

/** Las pestañas de un solo origen, en su orden. */
const SOURCES = (["global", "7tv", "channel"] as const).flatMap(kind =>
    ([Platform.Twitch, Platform.Kick] as const).map(platform => ({ id: `${kind}-${platform}` as const, kind, platform }))
);

/** Los últimos emotes elegidos (recentKey), en este equipo. */
const RECENT_KEY = "wavyn.emotes.recent";

function readRecent(): string[] {
    try {
        const recent: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");

        return Array.isArray(recent) ? recent.filter(key => typeof key === "string") : [];
    } catch {
        return [];
    }
}

function saveRecent(picked: PickedEmote) {
    try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(addRecent(readRecent(), recentKey(picked))));
    } catch {
        // Sin almacenamiento, no hay recientes
    }
}

interface Props {
    /** Los emotes de los chats elegidos; se piden al abrir el selector y si cambian los chats (`chats`). */
    load: () => Promise<ChatEmoteGroup[]>;
    /** Los chats elegidos: sus pestañas, y cuándo volver a pedirlos. */
    chats: readonly SendPlatform[];
    disabled?: boolean;
    onPick: (emote: ChatEmote, group: ChatEmoteGroup) => void;
}

/**
 * El botón de los emotes del campo para escribir y su lista, con buscador y pestañas por su origen. Se queda abierta para
 * elegir varios, hasta pulsar fuera o enviar el mensaje.
 */
export default function EmotePicker({ load, chats, disabled = false, onPick }: Readonly<Props>) {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    /** Null mientras se cargan. */
    const [groups, setGroups] = useState<ChatEmoteGroup[] | null>(null);
    /** Null hasta elegir una: los recientes si hay, y si no, todos. */
    const [chosenTab, setChosenTab] = useState<Tab | null>(null);
    // Se leen al abrir y al cambiar de pestaña, y no al elegir uno: se moverían bajo el ratón
    const [recent, setRecent] = useState<string[]>([]);

    // Al enviar el mensaje se deshabilita: se cierra, para que no vuelva a aparecer cuando termine
    if (open && disabled) setOpen(false);

    const rootRef = useRef<HTMLDivElement>(null);
    const latest = useRef(load);
    latest.current = load;
    const chatsKey = chats.join(",");

    useEffect(() => {
        if (!open) return;

        let active = true;
        setGroups(null);
        setRecent(readRecent());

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
    }, [open, chatsKey]);

    useEffect(() => {
        if (!open) return;

        // Al pulsar fuera se cierra, también en el campo para escribir, y al irse a otra ventana o a un vídeo embebido
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const onBlur = () => setOpen(false);
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("blur", onBlur);

        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("blur", onBlur);
        };
    }, [open]);

    const recentEmotes = useMemo(() => findRecent(recent, groups ?? []), [recent, groups]);

    const sources = SOURCES.filter(({ platform }) => chats.includes(platform));
    const hasRecent = groups ? recentEmotes.length > 0 : recent.length > 0;
    const available = chosenTab === "recent" || chosenTab === "all" || sources.some(({ id }) => id === chosenTab);
    const tab: Tab = chosenTab && available ? chosenTab : hasRecent ? "recent" : "all";

    const title = ({ source, scope, platform }: ChatEmoteGroup) => {
        const name = source === "7tv" ? "7TV" : platform ? PLATFORM_LABELS[platform] : "";
        // Los de 7TV de un canal que no son los mismos en los dos chats: se dice de cuál
        const label = source === "7tv" && platform ? `${name} · ${PLATFORM_LABELS[platform]}` : name;

        return t(scope === "channel" ? "emotePicker.fromTheChannel" : "emotePicker.forEveryone", { name: label });
    };

    /** Lo que se ve: al buscar en los recientes, se busca en todos. */
    const sections = useMemo((): { group: ChatEmoteGroup | null; emotes: PickedEmote[] }[] => {
        if (tab === "recent" && !search.trim()) {
            return recentEmotes.length > 0 ? [{ group: null, emotes: recentEmotes }] : [];
        }

        const source = SOURCES.find(({ id }) => id === tab);
        const inTab = source
            ? filterGroups(groups ?? [], {
                  source: source.kind === "7tv" ? "7tv" : "platform",
                  platform: source.platform,
                  scope: source.kind === "7tv" ? undefined : source.kind
              })
            : mergeGroups(groups ?? []);

        return filterEmotes(inTab, search).map(group => ({
            group,
            emotes: group.emotes.map(emote => ({ emote, group }))
        }));
    }, [groups, recentEmotes, search, tab]);

    const nameOf = ({ name, subscribersOnly }: ChatEmote) =>
        subscribersOnly ? t("emotePicker.subscribersOnly", { name }) : name;

    function pick(picked: PickedEmote) {
        saveRecent(picked);
        onPick(picked.emote, picked.group);
    }

    function tabButton(id: Tab, label: string, icon: ReactNode, text: string) {
        return (
            <button
                key={id}
                type="button"
                className={tab === id ? "active" : undefined}
                aria-pressed={tab === id}
                aria-label={label}
                title={label}
                onClick={() => {
                    setChosenTab(id);
                    setRecent(readRecent());
                }}
            >
                {icon}
                {text}
            </button>
        );
    }

    const emptyText = () => {
        if (search.trim()) return t("emotePicker.noMatches");
        if (tab === "recent") return t("emotePicker.noRecent");

        return t(tab === "all" ? "emotePicker.none" : "emotePicker.noneHere");
    };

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

            {open && (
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
                            const first = search.trim() ? sections[0]?.emotes[0] : undefined;
                            if (first) pick(first);
                        }}
                    />

                    <WheelScroll
                        className="multi-chat-panel__emotes-tabs"
                        label="Emotes"
                    >
                        {tabButton("recent", t("emotePicker.recent"), <Clock size={16} />, t("emotePicker.recent"))}
                        {tabButton("all", t("emotePicker.all"), <LayoutGrid size={16} />, t("emotePicker.all"))}

                        {sources.map(({ id, kind, platform }) => {
                            const text =
                                kind === "7tv" ? "7TV" : t(kind === "global" ? "emotePicker.global" : "emotePicker.channel");

                            return tabButton(
                                id,
                                `${text} · ${PLATFORM_LABELS[platform]}`,
                                <SimpleIconComponent
                                    icon={PLATFORM_ICONS[platform]}
                                    size={16}
                                />,
                                text
                            );
                        })}
                    </WheelScroll>

                    <div className="multi-chat-panel__emotes-list">
                        {groups === null ? (
                            <p>{t("emotePicker.loading")}</p>
                        ) : sections.length === 0 ? (
                            <p>{emptyText()}</p>
                        ) : (
                            sections.map(({ group, emotes }) => (
                                <section key={group ? `${group.source}-${group.scope}-${group.platform ?? "all"}` : "recent"}>
                                    {group && <h3>{title(group)}</h3>}

                                    <div className="multi-chat-panel__emotes-grid">
                                        {emotes.map(picked => (
                                            <button
                                                key={recentKey(picked)}
                                                type="button"
                                                title={nameOf(picked.emote)}
                                                aria-label={nameOf(picked.emote)}
                                                onClick={() => pick(picked)}
                                            >
                                                <img
                                                    src={picked.emote.imageUrl}
                                                    alt=""
                                                    loading="lazy"
                                                />
                                                {picked.emote.subscribersOnly && <Lock size={10} />}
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
