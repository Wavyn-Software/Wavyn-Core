// components/Moderation/UnbanRequestsSection.tsx

import { Check, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useState } from "react";

import TwitchOnlySection, { type ModerationLayout } from "./TwitchOnlySection";
import { useToast } from "../../toast/ToastContext";
import { apiRequest } from "../../lib/api";

import type { UnbanRequest } from "../../shared/UnbanRequest";

const ENDPOINT = "/api/twitch/unban-requests";
const REFRESH_MS = 30_000;

const errorText = (error: unknown) => (error instanceof Error ? error.message : "No se pudo completar la acción.");

interface Props {
    /** Se envía con cada petición (en la web, el canal). */
    extra?: Record<string, string>;
    /** El chat de Kick: su API no tiene solicitudes de desbaneo. */
    kickLink?: string | null;
    openLink: (url: string) => void;
    /** Cuántas hay pendientes, para el título del botón. */
    onCount?: (count: number) => void;
    /** Una sección de panel (Wavyn - APP) o una columna por plataforma (un módulo de Wavyn - Moderation). */
    layout?: ModerationLayout;
    /** Lo que se muestra si a la cuenta de Twitch le falta el permiso: p. ej. un botón para volver a conectarla. */
    reconnect?: (reload: () => void) => ReactNode;
}

/** Las solicitudes de desbaneo pendientes de Twitch: aceptarlas (desbanea) o rechazarlas, con una respuesta opcional. */
export default function UnbanRequestsSection({ extra, kickLink, openLink, onCount, layout = "panel", reconnect }: Readonly<Props>) {
    const toast = useToast();

    const [requests, setRequests] = useState<UnbanRequest[] | null>(null);
    const [needsReconnect, setNeedsReconnect] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState<string | null>(null);

    const query = new URLSearchParams(extra).toString();

    const load = useCallback(async () => {
        try {
            const result = await apiRequest<{ requests?: UnbanRequest[]; needsReconnect?: boolean }>(
                `${ENDPOINT}${query ? `?${query}` : ""}`
            );

            setNeedsReconnect(Boolean(result.needsReconnect));
            setRequests(result.requests ?? []);
            setError(null);
            onCount?.(result.requests?.length ?? 0);
        } catch (loadError) {
            setError(errorText(loadError));
        }
    }, [query, onCount]);

    useEffect(() => {
        void load();
        const timer = setInterval(() => void load(), REFRESH_MS);

        return () => clearInterval(timer);
    }, [load]);

    async function resolve(request: UnbanRequest, approve: boolean) {
        setBusy(request.id);

        try {
            await apiRequest(ENDPOINT, {
                method: "PUT",
                body: { ...extra, id: request.id, approve, resolution: answers[request.id] }
            });
            toast.success({
                title: approve ? "Solicitud aceptada" : "Solicitud rechazada",
                message: approve ? `${request.userName} ya no está baneado.` : request.userName
            });
            await load();
        } catch (resolveError) {
            toast.error({ title: "No se pudo responder la solicitud", message: errorText(resolveError) });
        } finally {
            setBusy(null);
        }
    }

    return (
        <TwitchOnlySection
            layout={layout}
            title="Solicitudes de desbaneo"
            description={layout === "panel" ? "Twitch. Al aceptar una, se quita el baneo." : "Al aceptar una, se quita el baneo."}
            kickMissing="solicitudes de desbaneo"
            kickLink={kickLink}
            openLink={openLink}
        >
            {error && <p className="moderation-tools__notice">{error}</p>}
            {needsReconnect && (
                <p className="moderation-tools__notice">
                    A la cuenta de Twitch le falta el permiso de ver las solicitudes de desbaneo.
                </p>
            )}
            {needsReconnect && reconnect?.(() => void load())}
            {requests && !needsReconnect && requests.length === 0 && (
                <p className="moderation-tools__notice">No hay solicitudes pendientes.</p>
            )}
            {!requests && !error && <p className="moderation-tools__notice">Cargando...</p>}

            {requests && requests.length > 0 && (
                <ul className="moderation-tools__list">
                    {requests.map(request => (
                        <li
                            key={request.id}
                            className="moderation-tools__item"
                        >
                            <div className="moderation-tools__head">
                                <strong>{request.userName}</strong>
                                {request.createdAt && <small>{new Date(request.createdAt).toLocaleString("es-ES")}</small>}
                            </div>

                            <p className="moderation-tools__text">{request.text || "Sin mensaje."}</p>

                            <input
                                className="panel-input panel-text"
                                type="text"
                                maxLength={500}
                                value={answers[request.id] ?? ""}
                                disabled={busy === request.id}
                                placeholder="Respuesta para el usuario (opcional)"
                                aria-label={`Respuesta para ${request.userName}`}
                                onChange={event => setAnswers(current => ({ ...current, [request.id]: event.target.value }))}
                            />

                            <div className="moderation-tools__actions">
                                <button
                                    type="button"
                                    className="panel-button"
                                    disabled={busy === request.id}
                                    onClick={() => void resolve(request, true)}
                                >
                                    <Check size={13} />
                                    Aceptar y desbanear
                                </button>
                                <button
                                    type="button"
                                    className="panel-button"
                                    disabled={busy === request.id}
                                    onClick={() => void resolve(request, false)}
                                >
                                    <X size={13} />
                                    Rechazar
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

        </TwitchOnlySection>
    );
}
