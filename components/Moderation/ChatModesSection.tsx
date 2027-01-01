// components/Moderation/ChatModesSection.tsx

import { Check, ExternalLink } from "lucide-react";
import { type ReactNode, useState } from "react";

import { t } from "../../i18n";
import type { ChatModes } from "../../shared/ChatModes";
import { Platform } from "../../shared/Platform";
import { useToast } from "../../toast/ToastContext";
import { Switch } from "../Panel/Fields";
import PanelSection from "../Panel/PanelSection";
import PlatformTitle from "../Panel/PlatformTitle";
import ConfirmModal from "../ui/ConfirmModal";
import TimeInput from "../ui/TimeInput";
import type { ModerationLayout } from "./TwitchOnlySection";

/** Lo que admite Twitch, en segundos. */
const MIN_SLOW = 3;
const MAX_SLOW = 120;
const DEFAULT_SLOW = 30;

/** Minutos que hay que llevar siguiendo el canal: tres meses, como mucho. */
const MAX_FOLLOWERS = 129_600;
const DEFAULT_FOLLOWERS = 10;

/** Lo que se cambia: los modos o el modo escudo. */
export type ChatModesChange = Partial<ChatModes> | { shield: boolean };

interface Limit {
    /** Qué se elige, para los lectores de pantalla. */
    label: string;
    /** En segundos. */
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
}

interface ModeProps {
    label: string;
    hint: string;
    active: boolean;
    disabled: boolean;
    onToggle: (active: boolean) => void;
    /** El tiempo del modo, si está activado. */
    limit?: Limit | null;
}

function Mode({ label, hint, active, disabled, onToggle, limit }: Readonly<ModeProps>) {
    return (
        <div className="chat-modes__mode">
            <Switch
                checked={active}
                disabled={disabled}
                onChange={onToggle}
                label={
                    <span className="chat-modes__text">
                        <strong>{label}</strong>
                        <small>{hint}</small>
                    </span>
                }
            />

            {limit && (
                <div className="chat-modes__limit">
                    <TimeInput
                        value={limit.value}
                        label={limit.label}
                        min={limit.min}
                        max={limit.max}
                        disabled={disabled}
                        onChange={seconds => seconds !== null && limit.onChange(seconds)}
                    />
                </div>
            )}
        </div>
    );
}

interface Props {
    /** Los modos del chat de Twitch; null mientras no se saben. */
    modes: ChatModes | null;
    /** Si está el modo escudo; null mientras no se sabe. */
    shield: boolean | null;
    /** Cambia los modos o el modo escudo en Twitch; si no se puede, lanza el error. */
    update: (change: ChatModesChange) => Promise<void>;
    /** No se pueden cambiar (p. ej., a la cuenta le faltan permisos). */
    disabled?: boolean;
    /** Por qué no se pueden ver o cambiar. */
    notice?: string | null;
    /** Lo que se muestra bajo el aviso: p. ej. un botón para volver a conectar la cuenta. */
    reconnect?: ReactNode;
    /** El chat de Kick, donde se cambian los suyos; sin él, no se habla de Kick. */
    kickLink?: string | null;
    openLink: (url: string) => void;
    layout?: ModerationLayout;
}

/**
 * Los modos del chat de Twitch: se ven y se cambian, los haya puesto quien los haya puesto. Kick no deja verlos ni
 * cambiarlos desde su API: se abre su chat, donde los cambian los moderadores. Cada app los lee a su manera.
 */
export default function ChatModesSection({
    modes,
    shield,
    update: change,
    disabled: locked = false,
    notice,
    reconnect,
    kickLink,
    openLink,
    layout = "panel"
}: Readonly<Props>) {
    const toast = useToast();

    const [saving, setSaving] = useState(false);
    const [confirmingShield, setConfirmingShield] = useState(false);

    async function update(value: ChatModesChange) {
        setSaving(true);

        try {
            await change(value);
        } catch (error) {
            console.error("[Modos del chat] Error cambiando los modos del chat:", error);

            toast.error({
                title: t("chatModesSection.couldntChangeTheChatMode"),
                message: error instanceof Error ? error.message : t("chatModesSection.twitchError")
            });
        } finally {
            setSaving(false);
            setConfirmingShield(false);
        }
    }

    const { slow = null, followers = null, subscribers = false, emotes = false, unique = false } = modes ?? {};
    const disabled = saving || locked || modes === null;

    const twitchModes = (
        <div className="chat-modes">
            <Mode
                label={t("moderationLog.label.slow")}
                hint={t("chatModesSection.timeBetweenMessagesFromEachUser")}
                active={slow !== null}
                disabled={disabled}
                onToggle={active => void update({ slow: active ? DEFAULT_SLOW : null })}
                limit={
                    slow === null
                        ? null
                        : {
                              label: t("chatModesSection.timeBetweenMessages"),
                              value: slow,
                              min: MIN_SLOW,
                              max: MAX_SLOW,
                              onChange: value => void update({ slow: value })
                          }
                }
            />

            <Mode
                label={t("chatModesSection.followersOnly")}
                hint={t("chatModesSection.basedOnHowLongTheyHave")}
                active={followers !== null}
                disabled={disabled}
                onToggle={active => void update({ followers: active ? DEFAULT_FOLLOWERS : null })}
                limit={
                    followers === null
                        ? null
                        : {
                              label: t("chatModesSection.howLongTheyHaveFollowedThe"),
                              value: followers * 60,
                              min: 0,
                              max: MAX_FOLLOWERS * 60,
                              onChange: value => void update({ followers: Math.ceil(value / 60) })
                          }
                }
            />

            <Mode
                label={t("chatModesSection.subscribersOnly")}
                hint={t("chatModesSection.nobodyElseCanChat")}
                active={subscribers}
                disabled={disabled}
                onToggle={value => void update({ subscribers: value })}
            />

            <Mode
                label={t("chatModesSection.emotesOnly")}
                hint={t("chatModesSection.messagesCantContainText")}
                active={emotes}
                disabled={disabled}
                onToggle={value => void update({ emotes: value })}
            />

            <Mode
                label={t("moderationLog.label.uniquechat")}
                hint={t("chatModesSection.doesntAllowRepeatingTheSameMessage")}
                active={unique}
                disabled={disabled}
                onToggle={value => void update({ unique: value })}
            />

            <Mode
                label={t("chatModesSection.shieldMode")}
                hint={t("chatModesSection.theRestrictionsTheChannelHasSet")}
                active={shield ?? false}
                disabled={saving || locked || shield === null}
                onToggle={active => (active ? setConfirmingShield(true) : void update({ shield: false }))}
            />
        </div>
    );

    const openKick = kickLink && (
        <button
            type="button"
            className="panel-button"
            onClick={() => openLink(kickLink)}
        >
            {t("chatModesSection.openTheKickChat")}
            <ExternalLink size={13} />
        </button>
    );

    return (
        <>
            {layout === "columns" ? (
                <div className="moderation-modes">
                    <section>
                        {kickLink && <PlatformTitle platform={Platform.Twitch} />}
                        {notice && <p className="chat-modes__notice">{notice}</p>}
                        {reconnect}

                        {twitchModes}
                    </section>

                    {kickLink && (
                        <section>
                            <PlatformTitle platform={Platform.Kick} />

                            <p>{t("chatModesSection.kicksModesAreChangedInIts")}</p>

                            {openKick}
                        </section>
                    )}
                </div>
            ) : (
                <>
                    <PanelSection
                        title="Twitch"
                        description={t("chatModesSection.changesApplyRightAwayEvenIf")}
                    >
                        {notice && <p className="chat-modes__notice">{notice}</p>}
                        {reconnect}

                        {twitchModes}
                    </PanelSection>

                    {kickLink && (
                        <PanelSection
                            title="Kick"
                            description={t("chatModesSection.kickDoesntLetOtherAppsChange")}
                            actions={openKick}
                        />
                    )}
                </>
            )}

            <ConfirmModal
                open={confirmingShield}
                title={t("chatModesSection.turnOnShieldMode")}
                message={t("chatModesSection.theRestrictionsTheChannelHasSet2")}
                confirmText={t("chatModesSection.turnOn")}
                confirmIcon={Check}
                loadingText={t("chatModesSection.turningOn")}
                loading={saving}
                onConfirm={() => void update({ shield: true })}
                onCancel={() => setConfirmingShield(false)}
            />
        </>
    );
}
