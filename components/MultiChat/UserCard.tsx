// components/MultiChat/UserCard.tsx

import { AlertTriangle, Ban, CalendarDays, Clock, Crown, ExternalLink, Heart, type LucideIcon, Star, X } from "lucide-react";
import { type ReactNode, useEffect } from "react";

import { formatDate, formatNumber, t } from "../../i18n";
import { describeSanction, type Sanction, timeSince, type UserMessage, type ViewerInfo } from "../../lib/chat/userCard";
import type { ModerationAction } from "../../lib/chat/moderation";
import { getAuthorColor } from "../../lib/colors";
import type { ChatMessage } from "../../shared/ChatMessage";
import { Platform } from "../../shared/Platform";
import PlatformBadge from "./PlatformBadge";

const PANEL_BACKGROUND = "#0f141c";

export type UserAction = Exclude<ModerationAction, "deleteMessage">;

const ACTIONS: Record<UserAction, { icon: LucideIcon; label: string }> = {
    warn: {
        icon: AlertTriangle,
        get label() {
            return t("userCard.warn");
        }
    },
    timeout: {
        icon: Clock,
        get label() {
            return t("sanction.timeout");
        }
    },
    ban: {
        icon: Ban,
        get label() {
            return t("userCard.ban");
        }
    }
};

const PROFILE_URLS: Record<Platform, (user: ChatMessage["user"]) => string> = {
    [Platform.Twitch]: ({ username }) => `https://www.twitch.tv/${encodeURIComponent(username)}`,
    [Platform.Kick]: ({ username }) => `https://kick.com/${encodeURIComponent(username)}`,
    [Platform.YouTube]: ({ id }) => `https://www.youtube.com/channel/${encodeURIComponent(id)}`
};

const formatDay = (at: number) => formatDate(at, { day: "numeric", month: "long", year: "numeric" });

const formatMoment = (at: number) => formatDate(at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Fact({ icon: Icon, label, children }: Readonly<{ icon: LucideIcon; label: string; children: ReactNode }>) {
    return (
        <li>
            <Icon size={14} />
            <span>{label}</span>
            <div>{children}</div>
        </li>
    );
}

/** Una fecha con el tiempo que ha pasado. */
const Since = ({ at }: Readonly<{ at: number }>) => (
    <>
        {formatDay(at)} <small>({timeSince(at)})</small>
    </>
);

interface Props {
    /** El mensaje en el que se ha pulsado. */
    message: ChatMessage;
    /** Lo que dice la plataforma del usuario. Null mientras se carga. */
    info: ViewerInfo | null;
    /** Sus sanciones guardadas. Null mientras se cargan. */
    sanctions: Sanction[] | null;
    /** Lo que ha escrito. */
    messages: UserMessage[];
    /** Los mensajes aún se están cargando (si vienen del servidor). */
    messagesLoading?: boolean;
    /** Lo que hacer si a la cuenta le falta el permiso para saber si sigue el canal (`info.needsReconnect`). */
    reconnect?: ReactNode;
    /** Lo que se puede hacer con el usuario. */
    actions: UserAction[];
    onAction: (action: UserAction) => void;
    /** Abre su perfil en la plataforma; por defecto, en una ventana nueva. */
    onOpenLink?: (url: string) => void;
    onClose: () => void;
}

const openInNewWindow = (url: string) => void window.open(url, "_blank", "noopener,noreferrer");

/** La ficha de un usuario del chat: quién es, desde cuándo sigue el canal, sus sanciones y lo que ha escrito. */
export default function UserCard({
    message,
    info,
    sanctions,
    messages,
    messagesLoading = false,
    reconnect,
    actions,
    onAction,
    onOpenLink = openInNewWindow,
    onClose
}: Readonly<Props>) {
    const { platform, user, badges, isBroadcaster } = message;
    const avatar = info?.avatarUrl ?? user.profileImageUrl;

    useEffect(() => {
        const onKeyDown = ({ key }: KeyboardEvent) => {
            if (key === "Escape") onClose();
        };

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    return (
        <div
            className="user-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-card-title"
            onMouseDown={event => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="user-card__content">
                <header className="user-card__header">
                    {avatar ? (
                        <img
                            src={avatar}
                            alt=""
                        />
                    ) : (
                        <span className="user-card__initial">{user.displayName.charAt(0).toUpperCase()}</span>
                    )}

                    <div className="user-card__name">
                        <h2
                            id="user-card-title"
                            style={{ color: getAuthorColor(user.color ?? "#000000", PANEL_BACKGROUND) }}
                        >
                            {user.displayName}
                        </h2>

                        <div>
                            <PlatformBadge platform={platform} />

                            {badges?.map(
                                ({ id, imageUrl }) =>
                                    imageUrl && (
                                        <img
                                            key={id}
                                            src={imageUrl}
                                            alt=""
                                        />
                                    )
                            )}

                            <button
                                type="button"
                                onClick={() => onOpenLink(PROFILE_URLS[platform](user))}
                            >
                                {t("userCard.viewProfile")} <ExternalLink size={11} />
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        aria-label={t("moderationModals.close")}
                        onClick={onClose}
                    >
                        <X size={18} />
                    </button>
                </header>

                <div className="user-card__body">
                    {platform !== Platform.YouTube && (
                        <ul className="user-card__facts">
                            {/* Nadie puede seguir su propio canal */}
                            {isBroadcaster ? (
                                <Fact
                                    icon={Crown}
                                    label={t("userCard.channel")}
                                >
                                    {t("userCard.owner")}
                                </Fact>
                            ) : (
                                <Fact
                                    icon={Heart}
                                    label={t("userCard.followsTheChannel")}
                                >
                                    {!info ? (
                                        t("userCard.loading")
                                    ) : info.followedAt ? (
                                        <Since at={info.followedAt} />
                                    ) : info.followedAt === null ? (
                                        t("userCard.no")
                                    ) : info.needsReconnect && reconnect ? (
                                        reconnect
                                    ) : (
                                        t("userCard.notAvailable")
                                    )}
                                </Fact>
                            )}

                            {isBroadcaster && info?.followers !== undefined && (
                                <Fact
                                    icon={Heart}
                                    label={t("userCard.followers")}
                                >
                                    {formatNumber(info.followers)}
                                </Fact>
                            )}

                            {info?.createdAt && (
                                <Fact
                                    icon={CalendarDays}
                                    label={t("userCard.accountCreated")}
                                >
                                    <Since at={info.createdAt} />
                                </Fact>
                            )}

                            {info?.subscribedMonths ? (
                                <Fact
                                    icon={Star}
                                    label={t("userCard.subscription")}
                                >
                                    {t("time.months", { count: info.subscribedMonths })}
                                </Fact>
                            ) : null}
                        </ul>
                    )}

                    {platform !== Platform.YouTube && !isBroadcaster && (
                        <section>
                            <h3>
                                {t("userCard.sanctions")}
                                {sanctions && sanctions.length > 0 && ` (${sanctions.length})`}
                            </h3>

                            {sanctions && sanctions.length > 0 ? (
                                <ul className="user-card__list">
                                    {sanctions.map(sanction => (
                                        <li
                                            key={sanction.id}
                                            className={`user-card__sanction user-card__sanction--${sanction.action}`}
                                        >
                                            <time>{formatMoment(sanction.at)}</time>
                                            <span>
                                                {describeSanction(sanction)}
                                                {sanction.detail && <small>{sanction.detail}</small>}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p>{sanctions ? t("userCard.noneSavedInWavyn") : t("userCard.loading")}</p>
                            )}
                        </section>
                    )}

                    <section>
                        <h3>
                            {t("userCard.messages")}
                            {messages.length > 0 && ` (${messages.length})`}
                        </h3>

                        {messages.length > 0 ? (
                            <ul className="user-card__list">
                                {messages.map(({ id, at, text, deleted }) => (
                                    <li
                                        key={id}
                                        className={deleted ? "user-card__deleted" : undefined}
                                        title={deleted ? t("userCard.deletedFromTheChat") : undefined}
                                    >
                                        <time>{formatDate(at, { hour: "2-digit", minute: "2-digit" })}</time>
                                        <span>{text}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p>{messagesLoading ? t("userCard.loading") : t("userCard.hasntWrittenAnythingSinceTheChat")}</p>
                        )}
                    </section>
                </div>

                {actions.length > 0 && (
                    <footer className="user-card__footer">
                        {actions.map(action => {
                            const { icon: Icon, label } = ACTIONS[action];

                            return (
                                <button
                                    key={action}
                                    type="button"
                                    className={action === "ban" ? "user-card__ban" : undefined}
                                    onClick={() => onAction(action)}
                                >
                                    <Icon size={14} />
                                    {label}
                                </button>
                            );
                        })}
                    </footer>
                )}
            </div>
        </div>
    );
}
