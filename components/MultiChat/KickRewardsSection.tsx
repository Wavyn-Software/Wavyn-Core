// components/MultiChat/KickRewardsSection.tsx

import { ExternalLink, EyeOff, Pause, Pencil, Play, Plus, Save, Trash2, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";

import { t } from "../../i18n";
import { ColorInput, Switch } from "../Panel/Fields";
import PanelSection from "../Panel/PanelSection";
import ConfirmButton from "../ui/ConfirmButton";
import NumberInput from "../ui/NumberInput";
import StableLabel from "../ui/StableLabel";
import { useToast } from "../../toast/ToastContext";
import { apiRequest } from "../../lib/api";

import type { KickReward, KickRewards } from "../../shared/KickReward";

const ENDPOINT = "/api/kick/rewards";
const MAX_REWARDS = 50;

const errorText = (error: unknown) =>
    error instanceof Error ? error.message : t("blockedTermsSection.theActionCouldNotBeCompleted");

type Draft = Omit<KickReward, "id" | "paused"> & { id?: string };

const EMPTY: Draft = {
    title: "",
    description: "",
    cost: 100,
    color: "#00e701",
    enabled: true,
    userInput: false,
    skipQueue: false
};

interface Props {
    /** Se envía con cada petición (en la web, el canal). */
    extra?: Record<string, string>;
    /** Donde se gestionan las de Twitch. */
    twitchLink?: string | null;
    openLink: (url: string) => void;
    /** Con qué método se guardan los cambios en el servidor de la app. */
    updateMethod?: "PATCH" | "PUT";
    /** Lo que se muestra si a la cuenta de Kick le faltan los permisos: p. ej. un botón para volver a conectarla. */
    reconnect?: (reload: () => void) => ReactNode;
}

/** Las recompensas de puntos de Kick: crearlas, editarlas, pausarlas y borrarlas. Las de Twitch, en su panel. */
export default function KickRewardsSection({ extra, twitchLink, openLink, updateMethod = "PATCH", reconnect }: Readonly<Props>) {
    const toast = useToast();

    const [data, setData] = useState<KickRewards | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [busy, setBusy] = useState(false);

    const query = new URLSearchParams(extra).toString();

    const load = useCallback(async () => {
        try {
            setData(await apiRequest<KickRewards>(`${ENDPOINT}${query ? `?${query}` : ""}`));
            setError(null);
        } catch (loadError) {
            setError(errorText(loadError));
        }
    }, [query]);

    useEffect(() => {
        void load();
    }, [load]);

    async function send(method: "POST" | "PATCH" | "PUT" | "DELETE", body: Record<string, unknown>, done: string) {
        setBusy(true);

        try {
            await apiRequest(ENDPOINT, { method, body: { ...extra, ...body } });
            toast.success({ title: done, message: "Kick" });
            await load();
            return true;
        } catch (sendError) {
            toast.error({ title: t("kickRewardsSection.couldntChangeTheReward"), message: errorText(sendError) });
            return false;
        } finally {
            setBusy(false);
        }
    }

    async function save() {
        if (!draft) return;

        const { id, ...fields } = draft;
        const ok = id
            ? await send(updateMethod, { id, ...fields }, t("kickRewardsSection.rewardSaved"))
            : await send("POST", fields, t("kickRewardsSection.rewardCreated"));

        if (ok) setDraft(null);
    }

    const rewards = data?.rewards ?? [];
    const twitch = twitchLink && (
        <button
            type="button"
            className="panel-button"
            onClick={() => openLink(twitchLink)}
        >
            {t("kickRewardsSection.twitchRewards")}
            <ExternalLink size={13} />
        </button>
    );

    return (
        <PanelSection
            title={t("kickRewardsSection.kickRewards")}
            description={t("kickRewardsSection.kickOnlyAllowsEditingOrDeleting")}
        >
            {error && <p className="stream-info__notice">{error}</p>}
            {!data && !error && <p className="stream-info__notice">{t("blockedTermsSection.loading")}</p>}
            {data?.needsReconnect && (
                <>
                    <p className="stream-info__notice">{t("kickRewardsSection.theKickAccountIsMissingThe")}</p>
                    {reconnect?.(() => void load())}
                </>
            )}

            {data && !data.needsReconnect && (
                <>
                    {rewards.length === 0 && (
                        <p className="stream-info__notice">{t("kickRewardsSection.theChannelHasNoRewards")}</p>
                    )}

                    <ul className="kick-rewards">
                        {rewards.map(reward => (
                            <li
                                key={reward.id}
                                className={`kick-rewards__item${!reward.enabled ? " kick-rewards__item--off" : reward.paused ? " kick-rewards__item--paused" : ""}`}
                            >
                                <span
                                    className="kick-rewards__color"
                                    style={{ background: reward.color || "#00e701" }}
                                />
                                <span className="kick-rewards__text">
                                    <strong>
                                        {reward.title}

                                        {!reward.enabled ? (
                                            <span className="kick-rewards__state kick-rewards__state--off">
                                                <EyeOff size={11} />
                                                {t("kickRewardsSection.disabled")}
                                            </span>
                                        ) : (
                                            reward.paused && (
                                                <span className="kick-rewards__state kick-rewards__state--paused">
                                                    <Pause size={11} />
                                                    {t("kickRewardsSection.paused")}
                                                </span>
                                            )
                                        )}
                                    </strong>
                                    <small>{t("kickRewards.points", { cost: reward.cost })}</small>
                                </span>

                                <button
                                    type="button"
                                    className={`kick-rewards__button${reward.paused ? " kick-rewards__button--resume" : ""}`}
                                    title={reward.paused ? t("kickRewardsSection.resume") : t("kickRewardsSection.pause")}
                                    disabled={busy}
                                    onClick={() =>
                                        void send(
                                            updateMethod,
                                            { id: reward.id, paused: !reward.paused },
                                            reward.paused
                                                ? t("kickRewardsSection.rewardResumed")
                                                : t("kickRewardsSection.rewardPaused")
                                        )
                                    }
                                >
                                    {reward.paused ? <Play size={13} /> : <Pause size={13} />}
                                </button>
                                <button
                                    type="button"
                                    className="kick-rewards__button"
                                    title={t("kickRewardsSection.edit")}
                                    disabled={busy}
                                    onClick={() => setDraft({ ...reward, color: reward.color || EMPTY.color })}
                                >
                                    <Pencil size={13} />
                                </button>
                                <ConfirmButton
                                    className="kick-rewards__button kick-rewards__button--danger"
                                    title={t("common.clear")}
                                    disabled={busy}
                                    message={t("kickRewardsSection.deleteTheReward", { title: reward.title })}
                                    onConfirm={() =>
                                        void send("DELETE", { id: reward.id }, t("kickRewardsSection.rewardDeleted"))
                                    }
                                >
                                    <Trash2 size={13} />
                                </ConfirmButton>
                            </li>
                        ))}
                    </ul>

                    {draft ? (
                        <form
                            className="kick-rewards__form"
                            onSubmit={event => {
                                event.preventDefault();
                                void save();
                            }}
                        >
                            <div className="kick-rewards__row">
                                <input
                                    className="panel-input panel-text"
                                    type="text"
                                    value={draft.title}
                                    maxLength={50}
                                    disabled={busy}
                                    placeholder={t("kickRewardsSection.name")}
                                    aria-label={t("kickRewardsSection.rewardName")}
                                    onChange={event => setDraft({ ...draft, title: event.target.value })}
                                />
                                <NumberInput
                                    className="panel-input kick-rewards__cost"
                                    min={1}
                                    step={10}
                                    value={draft.cost}
                                    disabled={busy}
                                    aria-label={t("kickRewardsSection.costInPoints")}
                                    title={t("kickRewardsSection.costInPoints")}
                                    onChange={event => setDraft({ ...draft, cost: Math.max(1, Number(event.target.value) || 1) })}
                                />
                                <div className="kick-rewards__color-input">
                                    <ColorInput
                                        value={draft.color || "#00E701"}
                                        disabled={busy}
                                        onChange={color => setDraft({ ...draft, color })}
                                    />
                                </div>
                            </div>

                            <textarea
                                className="panel-input panel-textarea kick-rewards__description"
                                rows={3}
                                value={draft.description}
                                maxLength={200}
                                disabled={busy}
                                placeholder={t("kickRewardsSection.descriptionOptional")}
                                aria-label={t("kickRewardsSection.description")}
                                onChange={event => setDraft({ ...draft, description: event.target.value })}
                            />

                            <div className="kick-rewards__checks">
                                <Switch
                                    checked={draft.enabled}
                                    disabled={busy}
                                    label={t("kickRewardsSection.enabled")}
                                    onChange={checked => setDraft({ ...draft, enabled: checked })}
                                />
                                <Switch
                                    checked={draft.userInput}
                                    disabled={busy}
                                    label={t("kickRewardsSection.asksForTextWhenRedeemed")}
                                    onChange={checked => setDraft({ ...draft, userInput: checked })}
                                />
                                <Switch
                                    checked={draft.skipQueue}
                                    disabled={busy}
                                    label={t("kickRewardsSection.completesItselfWhenRedeemed")}
                                    onChange={checked => setDraft({ ...draft, skipQueue: checked })}
                                />
                            </div>

                            <div className="kick-rewards__row">
                                <button
                                    type="submit"
                                    className="panel-button"
                                    disabled={busy || !draft.title.trim()}
                                >
                                    <StableLabel
                                        icon={draft.id ? <Save size={14} /> : <Plus size={14} />}
                                        options={[t("kickRewardsSection.createReward"), t("kickRewardsSection.save")]}
                                        current={draft.id ? 1 : 0}
                                    />
                                </button>
                                <button
                                    type="button"
                                    className="panel-button"
                                    disabled={busy}
                                    onClick={() => setDraft(null)}
                                >
                                    <X size={14} />
                                    {t("common.cancel")}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="kick-rewards__row">
                            {rewards.length < MAX_REWARDS && (
                                <button
                                    type="button"
                                    className="panel-button"
                                    disabled={busy}
                                    onClick={() => setDraft({ ...EMPTY })}
                                >
                                    <Plus size={13} />
                                    {t("kickRewardsSection.newReward")}
                                </button>
                            )}
                            <button
                                type="button"
                                className="panel-button"
                                onClick={() => openLink(data.link)}
                            >
                                {t("kickRewardsSection.openTheKickDashboard")}
                                <ExternalLink size={13} />
                            </button>
                            {twitch}
                        </div>
                    )}
                </>
            )}

            {(!data || data.needsReconnect) && twitch && <div className="kick-rewards__row">{twitch}</div>}
        </PanelSection>
    );
}
