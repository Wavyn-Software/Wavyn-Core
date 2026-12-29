// components/MultiChat/PollsSection.tsx

import { ExternalLink, Minus, Plus } from "lucide-react";
import { type CSSProperties, type ReactNode, useCallback, useEffect, useState } from "react";
import { type SimpleIcon, siKick, siTwitch } from "simple-icons";

import { t } from "../../i18n";
import SimpleIconComponent from "../Icons/SimpleIconComponent";
import { Switch } from "../Panel/Fields";
import NumberInput from "../ui/NumberInput";
import Select from "../ui/Select";
import PanelSection from "../Panel/PanelSection";
import { useToast } from "../../toast/ToastContext";
import { apiRequest } from "../../lib/api";

import type { Poll, Polls, Prediction } from "../../shared/Polls";

const ENDPOINT = "/api/twitch/polls";
const REFRESH_MS = 5000;

const POLL_DURATIONS = [
    { label: "30 s", seconds: 30 },
    { label: "1 min", seconds: 60 },
    { label: "2 min", seconds: 120 },
    { label: "3 min", seconds: 180 },
    { label: "5 min", seconds: 300 },
    { label: "10 min", seconds: 600 },
    { label: "30 min", seconds: 1800 }
];

const PREDICTION_WINDOWS = [
    { label: "30 s", seconds: 30 },
    { label: "1 min", seconds: 60 },
    { label: "2 min", seconds: 120 },
    { label: "5 min", seconds: 300 },
    { label: "10 min", seconds: 600 },
    { label: "30 min", seconds: 1800 }
];

/** Una columna de una plataforma: su icono y nombre, y lo que se puede hacer en ella. */
function PlatformColumn({ icon, label, children }: Readonly<{ icon: SimpleIcon; label: string; children: ReactNode }>) {
    return (
        <div
            className="polls__column"
            style={{ "--platform-color": `#${icon.hex}` } as CSSProperties}
        >
            <h3 className="polls__platform">
                <SimpleIconComponent
                    icon={icon}
                    color={`#${icon.hex}`}
                    size={14}
                />
                {label}
            </h3>

            {children}
        </div>
    );
}

/** Una duración, con el desplegable de Wavyn. */
function DurationChoice({
    label,
    options,
    value,
    disabled,
    onChange
}: Readonly<{
    label: string;
    options: readonly { label: string; seconds: number }[];
    value: number;
    disabled: boolean;
    onChange: (seconds: number) => void;
}>) {
    return (
        <div className="polls__field">
            <span className="polls__label">{label}</span>
            <Select
                value={String(value)}
                options={options.map(option => ({ value: String(option.seconds), label: option.label }))}
                disabled={disabled}
                onChange={seconds => onChange(Number(seconds))}
            />
        </div>
    );
}

/** Puntos del canal que cuesta cada voto extra, al activarlos. */
const DEFAULT_EXTRA_POINTS = 100;

const errorText = (error: unknown) =>
    error instanceof Error ? error.message : t("blockedTermsSection.theActionCouldNotBeCompleted");

/** Segundos que quedan desde `startedAt`, o null si ya ha pasado. */
function remaining(startedAt: string | null, seconds: number, now: number) {
    if (!startedAt) return null;

    const left = Math.round((Date.parse(startedAt) + seconds * 1000 - now) / 1000);

    return left > 0 ? left : null;
}

function formatTime(seconds: number) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Las opciones de una encuesta o predicción nueva: entre `min` y `max`. */
function OptionsEditor({
    options,
    min,
    max,
    disabled,
    onChange
}: Readonly<{ options: string[]; min: number; max: number; disabled: boolean; onChange: (options: string[]) => void }>) {
    return (
        <div className="polls__options">
            {options.map((option, index) => (
                <div
                    key={index}
                    className="polls__option"
                >
                    <input
                        className="panel-input panel-text"
                        type="text"
                        value={option}
                        maxLength={25}
                        disabled={disabled}
                        placeholder={t("pollsSection.option", { value: index + 1 })}
                        aria-label={t("pollsSection.option", { value: index + 1 })}
                        onChange={event => onChange(options.map((item, i) => (i === index ? event.target.value : item)))}
                    />

                    {options.length > min && (
                        <button
                            type="button"
                            className="polls__icon-button"
                            title={t("pollsSection.removeTheOption")}
                            disabled={disabled}
                            onClick={() => onChange(options.filter((_, i) => i !== index))}
                        >
                            <Minus size={13} />
                        </button>
                    )}
                </div>
            ))}

            {options.length < max && (
                <button
                    type="button"
                    className="panel-button polls__add"
                    disabled={disabled}
                    onClick={() => onChange([...options, ""])}
                >
                    <Plus size={13} />
                    {t("pollsSection.addOption")}
                </button>
            )}
        </div>
    );
}

/** Una barra por opción con su parte del total. */
function Results({
    items
}: Readonly<{ items: { id: string; title: string; value: number; detail: string; winner?: boolean }[] }>) {
    const total = items.reduce((sum, item) => sum + item.value, 0);

    return (
        <ul className="polls__results">
            {items.map(item => {
                const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;

                return (
                    <li
                        key={item.id}
                        className={item.winner ? "polls__result polls__result--winner" : "polls__result"}
                    >
                        <span
                            className="polls__bar"
                            style={{ width: `${percent}%` }}
                        />
                        <span className="polls__result-title">{item.title}</span>
                        <span className="polls__result-value">
                            {percent}% · {item.detail}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

interface Props {
    /** Se envía con cada petición (en la web, el canal). */
    extra?: Record<string, string>;
    /** Por qué no se pueden hacer desde aquí y dónde hacerlas; sin él, se puede. */
    blocked?: { reason: string; link?: string } | null;
    /** El chat de Kick, donde se hacen las suyas (su API no las tiene). */
    kickLink?: string | null;
    openLink: (url: string) => void;
    /** Solo la encuesta o solo la predicción (sus paneles); sin él, las dos (el Multi Chat). */
    only?: "poll" | "prediction";
    /** Con qué método se terminan, se quitan o se resuelven en el servidor de la app. */
    updateMethod?: "PATCH" | "PUT";
    /** Lo que se muestra si a la cuenta de Twitch le faltan los permisos: p. ej. un botón para volver a conectarla. */
    reconnect?: (reload: () => void) => ReactNode;
}

/** Encuestas y predicciones de Twitch: crear una, verla en directo y terminarla. */
export default function PollsSection({
    extra,
    blocked,
    kickLink,
    openLink,
    only,
    updateMethod = "PATCH",
    reconnect
}: Readonly<Props>) {
    const toast = useToast();

    const sectionTitle =
        only === "poll"
            ? t("pollsSection.polls")
            : only === "prediction"
              ? t("pollsSection.predictions")
              : t("pollsSection.pollsAndPredictions");

    const [polls, setPolls] = useState<Polls | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const [pollTitle, setPollTitle] = useState("");
    const [choices, setChoices] = useState(["", ""]);
    const [duration, setDuration] = useState(60);
    const [points, setPoints] = useState(0);

    const [predictionTitle, setPredictionTitle] = useState("");
    const [outcomes, setOutcomes] = useState(["", ""]);
    const [predictionWindow, setPredictionWindow] = useState(120);

    const query = new URLSearchParams(extra).toString();

    const load = useCallback(async () => {
        try {
            setPolls(await apiRequest<Polls>(`${ENDPOINT}${query ? `?${query}` : ""}`));
            setLoadError(null);
        } catch (error) {
            setLoadError(errorText(error));
        }
    }, [query]);

    useEffect(() => {
        if (blocked) return;

        void load();
        const timer = setInterval(() => {
            setNow(Date.now());
            void load();
        }, REFRESH_MS);

        return () => clearInterval(timer);
    }, [blocked, load]);

    async function send(method: "POST" | "PATCH" | "PUT", body: Record<string, unknown>, done: string) {
        setBusy(true);

        try {
            await apiRequest(ENDPOINT, { method, body: { ...extra, ...body } });
            toast.success({ title: done, message: "Twitch" });
            await load();
            return true;
        } catch (error) {
            toast.error({ title: t("pollsSection.theActionCouldNotBeCompleted"), message: errorText(error) });
            return false;
        } finally {
            setBusy(false);
        }
    }

    const kickColumn = kickLink && (
        <PlatformColumn
            icon={siKick}
            label="Kick"
        >
            <p className="stream-info__notice">{t("pollsSection.kickHasNoPollsOrPredictions")}</p>
            <div className="polls__links">
                <button
                    type="button"
                    className="panel-button"
                    onClick={() => openLink(kickLink)}
                >
                    {t("pollsSection.runThemInTheKickChat")}
                    <ExternalLink size={13} />
                </button>
            </div>
        </PlatformColumn>
    );

    if (blocked) {
        return (
            <PanelSection
                title={sectionTitle}
                tutorial="polls"
                description="Twitch"
            >
                <div className="polls__columns">
                    <PlatformColumn
                        icon={siTwitch}
                        label="Twitch"
                    >
                        <p className="stream-info__notice">{blocked.reason}</p>
                        {blocked.link && (
                            <div className="polls__links">
                                <button
                                    type="button"
                                    className="panel-button"
                                    onClick={() => openLink(blocked.link ?? "")}
                                >
                                    {t("pollsSection.openTwitch")}
                                    <ExternalLink size={13} />
                                </button>
                            </div>
                        )}
                    </PlatformColumn>

                    {kickColumn}
                </div>
            </PanelSection>
        );
    }

    const poll = polls?.poll;
    const prediction = polls?.prediction;
    const pollActive = poll?.status === "ACTIVE";
    const predictionOpen = prediction?.status === "ACTIVE" || prediction?.status === "LOCKED";

    function renderPoll(current: Poll) {
        const left = remaining(current.startedAt, current.duration, now);

        return (
            <div className="polls__current">
                <strong>{current.title}</strong>
                <small>
                    {pollActive
                        ? left !== null
                            ? t("pollsSection.endsIn", { time: formatTime(left) })
                            : t("pollsSection.ending")
                        : t("pollsSection.lastPoll")}
                </small>

                <Results
                    items={current.choices.map(choice => ({
                        id: choice.id,
                        title: choice.title,
                        value: choice.votes,
                        detail: t("pollsSection.votes", { count: choice.votes })
                    }))}
                />

                {pollActive && (
                    <div className="polls__actions">
                        <button
                            type="button"
                            className="panel-button"
                            disabled={busy}
                            onClick={() =>
                                void send(
                                    updateMethod,
                                    { kind: "poll", id: current.id, status: "TERMINATED" },
                                    t("pollsSection.pollEnded")
                                )
                            }
                        >
                            {t("pollsSection.endAndShowTheResult")}
                        </button>
                        <button
                            type="button"
                            className="panel-button"
                            disabled={busy}
                            onClick={() =>
                                void send(
                                    updateMethod,
                                    { kind: "poll", id: current.id, status: "ARCHIVED" },
                                    t("pollsSection.pollRemoved")
                                )
                            }
                        >
                            {t("pollsSection.removeWithoutAResult")}
                        </button>
                    </div>
                )}
            </div>
        );
    }

    function renderPrediction(current: Prediction) {
        const left = current.status === "ACTIVE" ? remaining(current.startedAt, current.window, now) : null;
        const statusText =
            current.status === "ACTIVE"
                ? left !== null
                    ? t("pollsSection.predictionsOpen", { time: formatTime(left) })
                    : t("pollsSection.closingPredictions")
                : current.status === "LOCKED"
                  ? t("pollsSection.predictionsClosedChooseTheOutcome")
                  : current.status === "RESOLVED"
                    ? t("pollsSection.lastPrediction")
                    : t("pollsSection.lastPredictionCanceled");

        return (
            <div className="polls__current">
                <strong>{current.title}</strong>
                <small>{statusText}</small>

                <Results
                    items={current.outcomes.map(outcome => ({
                        id: outcome.id,
                        title: outcome.title,
                        value: outcome.points,
                        detail: t("pollsSection.outcomeDetail", { users: outcome.users, points: outcome.points }),
                        winner: outcome.id === current.winnerId
                    }))}
                />

                {predictionOpen && (
                    <div className="polls__actions">
                        {current.status === "ACTIVE" && (
                            <button
                                type="button"
                                className="panel-button"
                                disabled={busy}
                                onClick={() =>
                                    void send(
                                        updateMethod,
                                        { kind: "prediction", id: current.id, status: "LOCKED" },
                                        t("pollsSection.predictionsClosed")
                                    )
                                }
                            >
                                {t("pollsSection.closePredictions")}
                            </button>
                        )}
                        {current.outcomes.map(outcome => (
                            <button
                                key={outcome.id}
                                type="button"
                                className="panel-button"
                                disabled={busy}
                                onClick={() =>
                                    void send(
                                        updateMethod,
                                        { kind: "prediction", id: current.id, status: "RESOLVED", winner: outcome.id },
                                        t("polls.wins", { title: outcome.title })
                                    )
                                }
                            >
                                {t("polls.wins", { title: outcome.title })}
                            </button>
                        ))}
                        <button
                            type="button"
                            className="panel-button"
                            disabled={busy}
                            title={t("pollsSection.refundsThePoints")}
                            onClick={() =>
                                void send(
                                    updateMethod,
                                    { kind: "prediction", id: current.id, status: "CANCELED" },
                                    t("pollsSection.predictionCanceled")
                                )
                            }
                        >
                            {t("pollsSection.cancelAndRefundThePoints")}
                        </button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <PanelSection
            title={sectionTitle}
            tutorial="polls"
            description={
                only === "poll"
                    ? t("pollsSection.thereCanOnlyBeOnePoll")
                    : only === "prediction"
                      ? t("pollsSection.thereCanOnlyBeOnePrediction")
                      : t("pollsSection.thereCanOnlyBeOnePoll2")
            }
        >
            <div className="polls__columns">
                <PlatformColumn
                    icon={siTwitch}
                    label="Twitch"
                >
                    {loadError && <p className="stream-info__notice">{loadError}</p>}
                    {!polls && !loadError && <p className="stream-info__notice">{t("blockedTermsSection.loading")}</p>}
                    {polls?.needsReconnect && <p className="stream-info__notice">{t("polls.missingPermissions")}</p>}
                    {polls?.needsReconnect && reconnect?.(() => void load())}

                    {polls && !polls.needsReconnect && (
                        <div className="polls__cards">
                            {only !== "prediction" && (
                                <section className="stream-info__platform polls">
                                    <h3>{t("pollsSection.poll")}</h3>

                                    {poll && renderPoll(poll)}

                                    {!pollActive && (
                                        <form
                                            className="polls__form"
                                            onSubmit={event => {
                                                event.preventDefault();
                                                void send(
                                                    "POST",
                                                    {
                                                        kind: "poll",
                                                        title: pollTitle,
                                                        choices,
                                                        duration,
                                                        points: points || undefined
                                                    },
                                                    t("pollsSection.pollStarted")
                                                ).then(ok => {
                                                    if (!ok) return;
                                                    setPollTitle("");
                                                    setChoices(["", ""]);
                                                });
                                            }}
                                        >
                                            <input
                                                className="panel-input panel-text"
                                                type="text"
                                                value={pollTitle}
                                                maxLength={60}
                                                disabled={busy}
                                                placeholder={t("pollsSection.question")}
                                                aria-label={t("pollsSection.pollQuestion")}
                                                onChange={event => setPollTitle(event.target.value)}
                                            />

                                            <OptionsEditor
                                                options={choices}
                                                min={2}
                                                max={5}
                                                disabled={busy}
                                                onChange={setChoices}
                                            />

                                            <DurationChoice
                                                label={t("moderationModals.duration")}
                                                options={POLL_DURATIONS}
                                                value={duration}
                                                disabled={busy}
                                                onChange={setDuration}
                                            />

                                            <div className="polls__extra">
                                                <Switch
                                                    checked={points > 0}
                                                    disabled={busy}
                                                    label={t("pollsSection.extraVotesWithChannelPoints")}
                                                    onChange={on => setPoints(on ? DEFAULT_EXTRA_POINTS : 0)}
                                                />

                                                {points > 0 && (
                                                    <label className="polls__points">
                                                        <NumberInput
                                                            className="panel-input"
                                                            min={1}
                                                            step={10}
                                                            value={points}
                                                            disabled={busy}
                                                            aria-label={t("pollsSection.pointsPerExtraVote")}
                                                            onChange={event =>
                                                                setPoints(Math.max(1, Number(event.target.value) || 1))
                                                            }
                                                        />
                                                        <span>{t("pollsSection.pointsPerVote")}</span>
                                                    </label>
                                                )}
                                            </div>

                                            <button
                                                type="submit"
                                                className="panel-button polls__submit"
                                                disabled={
                                                    busy ||
                                                    !pollTitle.trim() ||
                                                    choices.filter(choice => choice.trim()).length < 2
                                                }
                                            >
                                                {t("pollsSection.startPoll")}
                                            </button>
                                        </form>
                                    )}
                                </section>
                            )}

                            {only !== "poll" && (
                                <section className="stream-info__platform polls">
                                    <h3>{t("pollsSection.prediction")}</h3>

                                    {prediction && renderPrediction(prediction)}

                                    {!predictionOpen && (
                                        <form
                                            className="polls__form"
                                            onSubmit={event => {
                                                event.preventDefault();
                                                void send(
                                                    "POST",
                                                    {
                                                        kind: "prediction",
                                                        title: predictionTitle,
                                                        outcomes,
                                                        window: predictionWindow
                                                    },
                                                    t("pollsSection.predictionStarted")
                                                ).then(ok => {
                                                    if (!ok) return;
                                                    setPredictionTitle("");
                                                    setOutcomes(["", ""]);
                                                });
                                            }}
                                        >
                                            <input
                                                className="panel-input panel-text"
                                                type="text"
                                                value={predictionTitle}
                                                maxLength={45}
                                                disabled={busy}
                                                placeholder={t("pollsSection.whatsGoingToHappen")}
                                                aria-label={t("pollsSection.predictionQuestion")}
                                                onChange={event => setPredictionTitle(event.target.value)}
                                            />

                                            <OptionsEditor
                                                options={outcomes}
                                                min={2}
                                                max={10}
                                                disabled={busy}
                                                onChange={setOutcomes}
                                            />

                                            <DurationChoice
                                                label={t("pollsSection.openFor")}
                                                options={PREDICTION_WINDOWS}
                                                value={predictionWindow}
                                                disabled={busy}
                                                onChange={setPredictionWindow}
                                            />

                                            <button
                                                type="submit"
                                                className="panel-button polls__submit"
                                                disabled={
                                                    busy ||
                                                    !predictionTitle.trim() ||
                                                    outcomes.filter(outcome => outcome.trim()).length < 2
                                                }
                                            >
                                                {t("pollsSection.startPrediction")}
                                            </button>
                                        </form>
                                    )}
                                </section>
                            )}
                        </div>
                    )}
                </PlatformColumn>

                {kickColumn}
            </div>
        </PanelSection>
    );
}
