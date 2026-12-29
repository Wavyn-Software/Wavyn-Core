// hooks/useAppUpdate.ts

import { useSyncExternalStore } from "react";

import { compareVersions } from "../lib/compareVersions";

/** Cada cuánto se pregunta a la aplicación, que es de este equipo. */
const EVERY = 10_000;

/** Si la versión no deja de cambiar, no se recarga sin parar. */
const RELOAD_KEY = "wavyn-version-reload-at";
const RELOAD_GUARD = 30_000;

interface Answer {
    version?: string;
    /** La nueva, si la aplicación sabe que la hay. */
    available?: string | null;
}

let running: string | null = null;
let available: string | null = null;
let timer: number | undefined;

const listeners = new Set<() => void>();

/** Las páginas abiertas (también las fuentes de OBS) se recargan cuando la aplicación se ha actualizado. */
function reload() {
    try {
        if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < RELOAD_GUARD) return;

        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch {
        // Sin almacenamiento no se sabría si se acaba de recargar.
        return;
    }

    window.location.reload();
}

async function check() {
    try {
        const response = await fetch("/api/update/current", { cache: "no-store" });

        if (!response.ok) return;

        const answer = (await response.json()) as Answer;
        const isNew = answer.version && answer.available && compareVersions(answer.version, answer.available) < 0;
        const next = isNew ? (answer.available ?? "").replace(/^v/, "") : null;

        if (next !== available) {
            available = next;

            for (const listener of listeners) listener();
        }

        if (!answer.version) return;
        if (running !== null && running !== answer.version) reload();

        running = answer.version;
    } catch {
        // La aplicación está cerrada o actualizándose: cuando vuelva, sigue.
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    if (listeners.size === 1) {
        void check();
        timer = window.setInterval(() => void check(), EVERY);
    }

    return () => {
        listeners.delete(listener);

        if (listeners.size === 0) window.clearInterval(timer);
    };
}

/**
 * La versión nueva de la aplicación, si la hay. Mientras se usa, la página se recarga al actualizarse la aplicación: va en
 * la raíz de cada app, para que valga en todas sus páginas.
 */
export default function useAppUpdate() {
    return useSyncExternalStore(
        subscribe,
        () => available,
        () => null
    );
}
