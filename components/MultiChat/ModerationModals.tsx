// components/MultiChat/ModerationModals.tsx

import { Check, Pin, X } from "lucide-react";
import { useState } from "react";

import { t } from "../../i18n";
import PlatformTabs from "../Panel/PlatformTabs";

import { canPin, PIN_DURATIONS, PIN_UNAVAILABLE_REASONS } from "../../lib/chat/pin";

import type { ChatMessage } from "../../shared/ChatMessage";
import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import StableLabel from "../ui/StableLabel";
import TimeInput from "../ui/TimeInput";

const TIMEOUT_OPTIONS = [
    { label: "1s", seconds: 1 },
    { label: "30s", seconds: 30 },
    { label: "1m", seconds: 60 },
    { label: "10m", seconds: 600 },
    { label: "30m", seconds: 1800 },
    { label: "1h", seconds: 3600 },
    { label: "4h", seconds: 14400 },
    { label: "12h", seconds: 43200 },
    { label: "1d", seconds: 86400 },
    { label: "7d", seconds: 604800 },
    { label: "14d", seconds: 1209600 }
];

/** Dos semanas. */
const MAX_TIMEOUT = 1_209_600;

interface ModalShellProps {
    variant: "ban-modal" | "warn-modal" | "timeout-modal" | "pin-modal";
    title: string;
    platform: Platform;
    loading: boolean;
    onClose: () => void;
    children: React.ReactNode;
    footer?: React.ReactNode;
}

function ModalShell({ variant, title, platform, loading, onClose, children, footer }: Readonly<ModalShellProps>) {
    const titleId = `${variant}-title`;

    return (
        <div
            className={variant}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onMouseDown={event => {
                if (event.target === event.currentTarget && !loading) {
                    onClose();
                }
            }}
        >
            <div className={`${variant}__content`}>
                <header className={`${variant}__header`}>
                    <div>
                        <span>{t("moderationModals.moderationOf", { platform: PLATFORM_LABELS[platform] ?? platform })}</span>
                        <h2 id={titleId}>{title}</h2>
                    </div>

                    <button
                        type="button"
                        aria-label={t("moderationModals.close")}
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={18} />
                    </button>
                </header>

                <div className={`${variant}__body`}>{children}</div>

                <footer className={`${variant}__footer`}>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={14} />
                        {t("common.cancel")}
                    </button>

                    {footer}
                </footer>
            </div>
        </div>
    );
}

interface ReasonModalProps {
    kind: "ban" | "warn";
    message: ChatMessage;
    loading: boolean;
    onClose: () => void;
    onConfirm: (reason: string) => void;
}

const REASON_TEXTS = {
    ban: {
        variant: "ban-modal",
        get title() {
            return t("moderationModals.banUser");
        },
        get intro() {
            return t("moderationModals.youAreAboutToPermanentlyBan");
        },
        get label() {
            return t("moderationModals.reasonForTheBan");
        },
        get placeholder() {
            return t("moderationModals.explainWhyTheUserIsBeing");
        },
        get hint() {
            return t("moderationModals.theUserWillStayBannedUntil");
        },
        get confirm() {
            return t("moderationModals.confirmBan");
        },
        get loading() {
            return t("moderationModals.banning");
        },
        required: false
    },
    warn: {
        variant: "warn-modal",
        get title() {
            return t("moderationModals.warnUser");
        },
        get intro() {
            return t("moderationModals.youAreAboutToWarn");
        },
        get label() {
            return t("moderationModals.reasonForTheWarning");
        },
        get placeholder() {
            return t("moderationModals.explainWhyTheUserIsBeing2");
        },
        get hint() {
            return t("moderationModals.theUserWillStayWarnedUntil");
        },
        get confirm() {
            return t("moderationModals.confirmWarning");
        },
        get loading() {
            return t("moderationModals.warning");
        },
        required: true
    }
} as const;

/**
 * Modal con motivo para banear o advertir a un usuario.
 */
export function ReasonModal({ kind, message, loading, onClose, onConfirm }: Readonly<ReasonModalProps>) {
    const [reason, setReason] = useState("");

    const texts = REASON_TEXTS[kind];
    const inputId = `${kind}-reason`;

    return (
        <ModalShell
            variant={texts.variant}
            title={texts.title}
            platform={message.platform}
            loading={loading}
            onClose={onClose}
            footer={
                <button
                    type="button"
                    className={`${texts.variant}__confirm`}
                    onClick={() => onConfirm(reason.trim())}
                    disabled={loading || (texts.required && !reason.trim())}
                >
                    {loading ? texts.loading : texts.confirm}
                </button>
            }
        >
            <p>
                {texts.intro} <strong>{message.user.displayName}</strong>.
            </p>

            <label htmlFor={inputId}>{texts.label}</label>

            <textarea
                id={inputId}
                value={reason}
                onChange={event => setReason(event.target.value)}
                placeholder={texts.placeholder}
                maxLength={message.platform === Platform.Kick ? 100 : 500}
                rows={4}
                disabled={loading}
                autoFocus
            />

            <span className={`${texts.variant}__hint`}>{texts.hint}</span>
        </ModalShell>
    );
}

interface TimeoutModalProps {
    message: ChatMessage;
    loading: boolean;
    onClose: () => void;
    onConfirm: (seconds: number) => void;
}

export function TimeoutModal({ message, loading, onClose, onConfirm }: Readonly<TimeoutModalProps>) {
    const [seconds, setSeconds] = useState<number | null>(null);

    const confirm = () => seconds !== null && onConfirm(seconds);

    return (
        <ModalShell
            variant="timeout-modal"
            title={t("sanction.timeout")}
            platform={message.platform}
            loading={loading}
            onClose={onClose}
        >
            <div
                className={`timeout-modal__options ${loading ? "timeout-modal__options--loading" : ""}`}
                aria-hidden={loading}
            >
                {TIMEOUT_OPTIONS.map(option => (
                    <button
                        key={option.seconds}
                        type="button"
                        className="timeout-modal__option"
                        disabled={loading}
                        onClick={() => onConfirm(option.seconds)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            <div className="custom-time">
                <span>{t("time.custom")}</span>

                <TimeInput
                    live
                    label={t("time.custom")}
                    value={seconds}
                    min={1}
                    max={MAX_TIMEOUT}
                    disabled={loading}
                    onChange={setSeconds}
                    onEnter={confirm}
                />

                <button
                    type="button"
                    className="panel-button"
                    disabled={loading || seconds === null}
                    onClick={confirm}
                >
                    <Check size={14} />
                    {t("time.apply")}
                </button>
            </div>

            {loading && (
                <div
                    className="timeout-modal__loading-overlay"
                    role="status"
                    aria-live="polite"
                    aria-label={t("moderationModals.applyingTimeout")}
                >
                    <span className="timeout-modal__spinner" />
                </div>
            )}
        </ModalShell>
    );
}

interface PinModalProps {
    /** Mensaje del chat que se fija; sin él, se escribe un mensaje nuevo. */
    message?: ChatMessage;
    /** Texto inicial del mensaje nuevo (lo escrito en el campo del chat). */
    initialText?: string;
    loading: boolean;
    onClose: () => void;
    onConfirm: (durationSeconds: number | null, text?: string) => void;
}

/**
 * Fija un mensaje en el chat de Twitch durante el tiempo elegido. Sin
 * `message`, permite escribir un mensaje nuevo que se envía al chat y se fija.
 */
export function PinModal({ message, initialText, loading, onClose, onConfirm }: Readonly<PinModalProps>) {
    const [text, setText] = useState(initialText ?? "");
    const [platform, setPlatform] = useState(message?.platform ?? Platform.Twitch);
    // undefined = sin elegir; null = hasta el final del directo.
    const [duration, setDuration] = useState<number | null | undefined>(undefined);

    const compose = !message;
    const canConfirm = !loading && duration !== undefined && (!compose || Boolean(text.trim()));

    return (
        <ModalShell
            variant="pin-modal"
            title={compose ? t("moderationModals.pinNew") : t("chatComposer.pinMessage")}
            platform={platform}
            loading={loading}
            onClose={onClose}
            footer={
                <button
                    type="button"
                    className="pin-modal__confirm"
                    disabled={!canConfirm}
                    onClick={() => duration !== undefined && onConfirm(duration, compose ? text.trim() : undefined)}
                >
                    <StableLabel
                        icon={<Pin size={14} />}
                        options={[t("chatComposer.pinMessage"), t("moderationModals.pinning")]}
                        current={loading ? 1 : 0}
                    />
                </button>
            }
        >
            {compose ? (
                <>
                    <span className="pin-modal__label">{t("moderationModals.platform")}</span>

                    <PlatformTabs
                        value={platform}
                        onChange={setPlatform}
                        compact
                        disabled={Object.fromEntries(
                            Object.entries(PIN_UNAVAILABLE_REASONS).filter(([key]) => !canPin(key as Platform))
                        )}
                    />

                    <label htmlFor="pin-message-text">{t("moderationModals.message")}</label>

                    <textarea
                        id="pin-message-text"
                        value={text}
                        onChange={event => setText(event.target.value)}
                        placeholder={t("moderationModals.writeTheMessageThatWillBe")}
                        maxLength={500}
                        rows={3}
                        disabled={loading}
                        autoFocus
                    />
                </>
            ) : (
                <blockquote className="pin-modal__preview">
                    <strong>{message.user.displayName}:</strong>{" "}
                    {message.fragments?.map(fragment => fragment.text ?? "").join("")}
                </blockquote>
            )}

            <span className="pin-modal__label">{t("moderationModals.duration")}</span>

            <div
                className={`pin-modal__options ${loading ? "pin-modal__options--loading" : ""}`}
                role="radiogroup"
                aria-label={t("moderationModals.duration")}
            >
                {PIN_DURATIONS.map(option => (
                    <button
                        key={option.label}
                        type="button"
                        role="radio"
                        aria-checked={duration === option.seconds}
                        className={`pin-modal__option ${option.seconds === null ? "pin-modal__option--wide" : ""} ${
                            duration === option.seconds ? "pin-modal__option--active" : ""
                        }`}
                        disabled={loading}
                        onClick={() => setDuration(option.seconds)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            <div className="custom-time">
                <span>{t("time.custom")}</span>

                <TimeInput
                    live
                    label={t("time.custom")}
                    value={PIN_DURATIONS.some(option => option.seconds === duration) ? null : (duration ?? null)}
                    min={30}
                    max={1800}
                    disabled={loading}
                    onChange={seconds => setDuration(seconds ?? undefined)}
                />
            </div>

            <span className="pin-modal__hint">
                {t("moderationModals.pinHint")} {compose && `${t("moderationModals.pinCompose")} `}
                {t("moderationModals.pinOnlyTwitch")}
            </span>
        </ModalShell>
    );
}
