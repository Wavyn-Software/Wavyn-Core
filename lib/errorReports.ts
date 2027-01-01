// lib/errorReports.ts

/**
 * Para el `beforeSend` de Sentry en las páginas: pregunta a la aplicación si se envían los errores (desktop/errors.rs). Se
 * pregunta cada vez, para que apagarlo en los ajustes valga también en los overlays que ya están abiertos. Si la aplicación
 * no contesta, no se envía nada.
 */
export async function onlyIfAllowed<Event>(event: Event): Promise<Event | null> {
    try {
        const response = await fetch("/api/error-reports", { cache: "no-store" });

        return response.ok && ((await response.json()) as { sending?: boolean }).sending === true ? event : null;
    } catch {
        return null;
    }
}

/** Las integraciones de Sentry sin la de las sesiones, que envía cada visita sin pasar por `beforeSend`. */
export function withoutSessions<Integration extends { name: string }>(integrations: Integration[]): Integration[] {
    return integrations.filter(({ name }) => name !== "BrowserSession");
}
