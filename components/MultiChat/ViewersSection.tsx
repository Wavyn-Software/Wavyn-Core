// components/MultiChat/ViewersSection.tsx

import { Bot, Crown, Gem, type LucideIcon, MessageSquare, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import { formatNumber, t } from "../../i18n";
import { apiRequest } from "../../lib/api";
import { groupOf, hasBotBadge, roleOf, VIEWER_GROUPS, type ViewerGroup } from "../../lib/chat/viewerRoles";
import type { ChatMessage } from "../../shared/ChatMessage";
import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import type { Chatters, PlatformViewers, Viewer, Viewers } from "../../shared/PlatformViewers";
import PanelSection from "../Panel/PanelSection";
import PlatformTabs from "../Panel/PlatformTabs";

/** Los nombres que se dibujan en cada lista: con más, se buscan. */
const MAX_SHOWN = 300;

const PROFILE_URLS: Record<Platform, (viewer: Viewer) => string> = {
    [Platform.Twitch]: ({ username }) => `https://www.twitch.tv/${encodeURIComponent(username)}`,
    [Platform.Kick]: ({ username }) => `https://kick.com/${encodeURIComponent(username)}`,
    [Platform.YouTube]: ({ id }) => `https://www.youtube.com/channel/${encodeURIComponent(id)}`
};

const GROUP_ICONS: Record<ViewerGroup, LucideIcon> = {
    broadcaster: Crown,
    bot: Bot,
    moderator: ShieldCheck,
    vip: Gem,
    viewer: Users
};

/** Quiénes han escrito en cada chat, de los mensajes que se ven. */
function getWriters(messages: readonly ChatMessage[]) {
    const writers: Record<Platform, Map<string, Viewer>> = {
        [Platform.Twitch]: new Map(),
        [Platform.Kick]: new Map(),
        [Platform.YouTube]: new Map()
    };

    for (const message of messages) {
        const { platform, user, system, source } = message;
        if (system || !user?.username) continue;

        writers[platform]?.set(user.username.toLowerCase(), {
            id: user.id,
            username: user.username,
            displayName: user.displayName || user.username,
            // En un chat compartido, lo que es en otro canal no vale para este
            role: source?.own === false ? undefined : roleOf(message),
            bot: hasBotBadge(message)
        });
    }

    return writers;
}

const byName = (a: Viewer, b: Viewer) => a.displayName.localeCompare(b.displayName);

interface ListProps {
    platform: Platform;
    live: PlatformViewers;
    viewers: Viewer[];
    /** Los que han escrito, para marcarlos en la lista completa. */
    writers?: Map<string, Viewer>;
    /** Cuántos hay en el chat, si no están todos en la lista. */
    total?: number;
    search: string;
    note?: ReactNode;
    openLink: (url: string) => void;
}

function ViewerList({ platform, live, viewers, writers, total = viewers.length, search, note, openLink }: Readonly<ListProps>) {
    const found = viewers.filter(({ username, displayName }) => `${username} ${displayName}`.toLowerCase().includes(search));
    const hidden = search ? found.length - MAX_SHOWN : total - Math.min(found.length, MAX_SHOWN);

    /** Los que tienen abierto el canal en Wavyn - Moderation, también si están en el chat. */
    const mods = new Map(live.mods?.map(viewer => [viewer.username.toLowerCase(), viewer]));

    const byGroup = new Map<ViewerGroup, Viewer[]>(VIEWER_GROUPS.map(group => [group, []]));
    for (const viewer of found) {
        // En la lista completa, lo que Twitch no dice de quien ha escrito está en su mensaje
        const name = viewer.username.toLowerCase();
        const written = writers?.get(name);
        byGroup
            .get(
                groupOf({
                    ...viewer,
                    role: viewer.role ?? written?.role ?? mods.get(name)?.role,
                    bot: viewer.bot || written?.bot
                })
            )
            ?.push(viewer);
    }

    // Los que se dibujan, contados de arriba abajo: si no caben todos, faltan espectadores
    let room = MAX_SHOWN;
    const groups = VIEWER_GROUPS.flatMap(group => {
        const members = byGroup.get(group) ?? [];
        const shown = members.slice(0, room);
        room -= shown.length;

        return shown.length > 0 ? [{ group, count: members.length, shown }] : [];
    });

    return (
        <div className="viewers__platform">
            <p className="viewers__count">
                {!live.live
                    ? t("viewers.offline")
                    : live.viewers === null
                      ? t("viewers.unknown")
                      : t("viewers.count", { count: live.viewers })}
            </p>

            {note && <div className="viewers__note">{note}</div>}

            {found.length > 0 ? (
                <div className="viewers__list">
                    {groups.map(({ group, count, shown }) => {
                        const Icon = GROUP_ICONS[group];

                        return (
                            <section
                                key={group}
                                className={`viewers__group viewers__group--${group}`}
                            >
                                <h4>
                                    <Icon size={13} />
                                    {t(`viewers.group.${group}`)}
                                    <small>{formatNumber(count)}</small>
                                </h4>

                                <ul>
                                    {shown.map(viewer => (
                                        <li key={viewer.username}>
                                            <button
                                                type="button"
                                                title={t("viewers.openProfile", { name: viewer.displayName })}
                                                onClick={() => openLink(PROFILE_URLS[platform](viewer))}
                                            >
                                                <span>{viewer.displayName}</span>

                                                {mods.has(viewer.username.toLowerCase()) && (
                                                    <ShieldCheck
                                                        size={12}
                                                        aria-label={t("viewers.inModeration")}
                                                    />
                                                )}

                                                {writers?.has(viewer.username.toLowerCase()) && (
                                                    <MessageSquare
                                                        size={12}
                                                        aria-label={t("viewers.hasWritten")}
                                                    />
                                                )}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        );
                    })}

                    {hidden > 0 && <p className="viewers__more">{t("viewers.more", { count: hidden })}</p>}
                </div>
            ) : (
                <p className="viewers__note">{search ? t("viewers.notFound") : t("viewers.nobody")}</p>
            )}
        </div>
    );
}

interface Props {
    viewers: Viewers | null;
    messages: readonly ChatMessage[];
    /** De dónde sale la lista de Twitch. */
    chattersUrl?: string;
    /** Lo que se ofrece si a la cuenta de Twitch le falta el permiso. */
    reconnect: (reload: () => void) => ReactNode;
    /** Lo que se dice sin ninguna plataforma. */
    emptyText: string;
    openLink: (url: string) => void;
}

/** Quién ve el directo. Solo Twitch dice quién está en el chat; en las demás, los que han escrito. */
export default function ViewersSection({
    viewers,
    messages,
    chattersUrl = "/api/twitch/chatters",
    reconnect,
    emptyText,
    openLink
}: Readonly<Props>) {
    const [chatters, setChatters] = useState<Chatters | { error: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const [text, setText] = useState("");
    const [chosen, setChosen] = useState<Platform | null>(null);

    const search = text.trim().toLowerCase();
    const writers = useMemo(() => getWriters(messages), [messages]);
    const twitch = Boolean(viewers?.twitch.connected);

    const load = useCallback(async () => {
        setLoading(true);

        try {
            setChatters(await apiRequest<Chatters>(chattersUrl, { fallbackError: t("viewers.failed") }));
        } catch (error) {
            setChatters({ error: error instanceof Error ? error.message : String(error) });
        } finally {
            setLoading(false);
        }
    }, [chattersUrl]);

    useEffect(() => {
        // La lista llega del servidor
        if (twitch) void load();
    }, [twitch, load]);

    const all = chatters && "users" in chatters ? chatters.users : undefined;
    const connected = Object.values(Platform).filter(platform => viewers?.[platform]?.connected);

    /** La elegida; hasta entonces, la primera que esté en directo. */
    const selected =
        connected.find(platform => platform === chosen) ?? connected.find(platform => viewers?.[platform].live) ?? connected[0];
    const known = selected === Platform.Twitch && all ? all : selected ? [...writers[selected].values()] : [];

    // Los que moderan desde Wavyn - Moderation no siempre están en el chat de la plataforma
    const names = new Set(known.map(({ username }) => username.toLowerCase()));
    const added = (selected && viewers?.[selected].mods)?.filter(({ username }) => !names.has(username.toLowerCase())) ?? [];

    /** Por qué la lista no es completa. */
    function getNote(platform: Platform) {
        if (platform !== Platform.Twitch) return t("viewers.onlyWriters", { platform: PLATFORM_LABELS[platform] });
        if (!chatters) return t("viewers.loading");
        if ("error" in chatters) return chatters.error;
        if (!chatters.needsReconnect) return null;

        return (
            <>
                {t("viewers.needsPermission")}
                {reconnect(() => void load())}
            </>
        );
    }

    return (
        <PanelSection
            title={t("viewers.title")}
            actions={
                twitch && (
                    <button
                        type="button"
                        className="panel-button"
                        disabled={loading}
                        onClick={() => void load()}
                    >
                        <RefreshCw size={13} />
                        {t("viewers.refresh")}
                    </button>
                )
            }
        >
            {viewers && connected.length === 0 ? (
                <p className="viewers__note">{emptyText}</p>
            ) : (
                viewers &&
                selected && (
                    <div className="viewers">
                        <PlatformTabs
                            value={selected}
                            platforms={connected}
                            compact
                            onChange={setChosen}
                        />

                        <label className="panel-input viewers__search">
                            <Search size={14} />
                            <input
                                type="text"
                                value={text}
                                placeholder={t("viewers.search")}
                                aria-label={t("viewers.search")}
                                onChange={event => setText(event.target.value)}
                            />
                        </label>

                        <ViewerList
                            key={selected}
                            platform={selected}
                            live={viewers[selected]}
                            viewers={[...known, ...added].sort(byName)}
                            writers={known === all ? writers[selected] : undefined}
                            total={
                                known === all && chatters && "total" in chatters && chatters.total !== undefined
                                    ? chatters.total + added.length
                                    : undefined
                            }
                            search={search}
                            note={getNote(selected)}
                            openLink={openLink}
                        />
                    </div>
                )
            )}
        </PanelSection>
    );
}
