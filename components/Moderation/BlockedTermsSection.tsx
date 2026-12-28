// components/Moderation/BlockedTermsSection.tsx

import { Plus, Search, Trash2 } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";

import { formatDate, t } from "../../i18n";
import TwitchOnlySection, { type ModerationLayout } from "./TwitchOnlySection";
import { useToast } from "../../toast/ToastContext";
import { apiRequest } from "../../lib/api";

import type { BlockedTerm } from "../../shared/UnbanRequest";

const ENDPOINT = "/api/twitch/blocked-terms";

const errorText = (error: unknown) =>
    error instanceof Error ? error.message : t("blockedTermsSection.theActionCouldNotBeCompleted");

interface Props {
    /** Se envía con cada petición (en la web, el canal). */
    extra?: Record<string, string>;
    /** El chat de Kick: su API no tiene términos bloqueados. */
    kickLink?: string | null;
    openLink: (url: string) => void;
    /** Una sección de panel (Wavyn - APP) o una columna por plataforma (un módulo de Wavyn - Moderation). */
    layout?: ModerationLayout;
    /** Lo que se muestra si a la cuenta de Twitch le falta el permiso: p. ej. un botón para volver a conectarla. */
    reconnect?: (reload: () => void) => ReactNode;
}

/** Los términos bloqueados del chat de Twitch: buscarlos, añadirlos y quitarlos. */
export default function BlockedTermsSection({ extra, kickLink, openLink, layout = "panel", reconnect }: Readonly<Props>) {
    const toast = useToast();

    const [terms, setTerms] = useState<BlockedTerm[] | null>(null);
    const [needsReconnect, setNeedsReconnect] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [newTerm, setNewTerm] = useState("");
    const [search, setSearch] = useState("");
    const [busy, setBusy] = useState(false);

    const query = new URLSearchParams(extra).toString();

    const load = useCallback(async () => {
        try {
            const result = await apiRequest<{ terms?: BlockedTerm[]; needsReconnect?: boolean }>(
                `${ENDPOINT}${query ? `?${query}` : ""}`
            );

            setNeedsReconnect(Boolean(result.needsReconnect));
            setTerms(result.terms ?? []);
            setError(null);
        } catch (loadError) {
            setError(errorText(loadError));
        }
    }, [query]);

    useEffect(() => {
        void load();
    }, [load]);

    async function change(method: "POST" | "DELETE", body: Record<string, string>, done: string) {
        setBusy(true);

        try {
            await apiRequest(ENDPOINT, { method, body: { ...extra, ...body } });
            toast.success({ title: done, message: body.text ?? "Twitch" });
            await load();
            return true;
        } catch (changeError) {
            toast.error({ title: t("blockedTermsSection.couldntChangeTheTerm"), message: errorText(changeError) });
            return false;
        } finally {
            setBusy(false);
        }
    }

    const filter = search.trim().toLowerCase();
    const shown = (terms ?? []).filter(term => term.text.toLowerCase().includes(filter));

    return (
        <TwitchOnlySection
            layout={layout}
            title={t("blockedTermsSection.blockedTerms")}
            description={
                layout === "panel"
                    ? t("blockedTermsSection.twitchDeletesMessagesThatContainThem")
                    : t("blockedTermsSection.twitchDeletesMessagesThatContainThem")
            }
            kickMissing={t("blockedTermsSection.blockedTerms2")}
            kickLink={kickLink}
            openLink={openLink}
        >
            {error && <p className="moderation-tools__notice">{error}</p>}
            {needsReconnect && (
                <p className="moderation-tools__notice">{t("blockedTermsSection.theTwitchAccountIsMissingThe")}</p>
            )}
            {needsReconnect && reconnect?.(() => void load())}

            {terms && !needsReconnect && (
                <>
                    <form
                        className="moderation-tools__row"
                        onSubmit={event => {
                            event.preventDefault();
                            void change("POST", { text: newTerm.trim() }, t("moderationLog.label.add_blocked_term")).then(ok => {
                                if (ok) setNewTerm("");
                            });
                        }}
                    >
                        <input
                            className="panel-input panel-text"
                            type="text"
                            maxLength={500}
                            value={newTerm}
                            disabled={busy}
                            placeholder={t("blockedTermsSection.termToBlock")}
                            aria-label={t("blockedTermsSection.termToBlock")}
                            onChange={event => setNewTerm(event.target.value)}
                        />
                        <button
                            type="submit"
                            className="panel-button"
                            disabled={busy || newTerm.trim().length < 2}
                        >
                            <Plus size={13} />
                            {t("blockedTermsSection.block")}
                        </button>
                    </form>

                    {terms.length > 8 && (
                        <div className="moderation-tools__search">
                            <Search size={14} />
                            <input
                                className="panel-input panel-text"
                                type="search"
                                value={search}
                                placeholder={t("blockedTermsSection.searchTerms", { total: terms.length })}
                                aria-label={t("blockedTermsSection.searchForATerm")}
                                onChange={event => setSearch(event.target.value)}
                            />
                        </div>
                    )}

                    {terms.length === 0 ? (
                        <p className="moderation-tools__notice">{t("blockedTermsSection.thereAreNoBlockedTerms")}</p>
                    ) : (
                        <ul className="moderation-tools__terms">
                            {shown.map(term => (
                                <li key={term.id}>
                                    <span
                                        title={
                                            term.expiresAt
                                                ? t("blockedTerms.expires", {
                                                      date: formatDate(new Date(term.expiresAt), {
                                                          dateStyle: "short",
                                                          timeStyle: "medium"
                                                      })
                                                  })
                                                : undefined
                                        }
                                    >
                                        {term.text}
                                    </span>
                                    <button
                                        type="button"
                                        title={t("blockedTermsSection.removeTheTerm")}
                                        aria-label={t("blockedTermsSection.remove", { text: term.text })}
                                        disabled={busy}
                                        onClick={() =>
                                            void change(
                                                "DELETE",
                                                { id: term.id, text: term.text },
                                                t("blockedTermsSection.termRemoved")
                                            )
                                        }
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}

            {!terms && !error && <p className="moderation-tools__notice">{t("blockedTermsSection.loading")}</p>}
        </TwitchOnlySection>
    );
}
