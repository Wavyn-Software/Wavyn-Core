// hooks/useViewers.ts

import { useEffect, useState } from "react";

import { apiRequest } from "../lib/api";
import type { Viewers } from "../shared/PlatformViewers";

const INTERVAL = 30_000;

/** Cuántos ven el directo en cada plataforma, al día mientras se ve el panel. Null hasta saberlo. */
export default function useViewers(url = "/api/viewers") {
    const [viewers, setViewers] = useState<Viewers | null>(null);

    useEffect(() => {
        let active = true;

        function load() {
            if (document.hidden) return;

            apiRequest<Viewers>(url)
                .then(result => active && setViewers(result))
                // Sin respuesta, se queda lo último hasta la próxima
                .catch(error => console.warn("[Viewers] No se pudieron cargar los espectadores:", error));
        }

        load();
        const interval = setInterval(load, INTERVAL);
        document.addEventListener("visibilitychange", load);

        return () => {
            active = false;
            clearInterval(interval);
            document.removeEventListener("visibilitychange", load);
        };
    }, [url]);

    return viewers;
}
