// lib/tutorial.ts

/** Los tutoriales que ya se han mostrado en este navegador, por su id. */
const SEEN_KEY = "wavyn.tutorials";

/** Entre el elemento señalado y la tarjeta. */
const GAP = 14;
/** Entre la tarjeta y el borde de la ventana. */
const MARGIN = 12;

export interface Box {
    left: number;
    top: number;
    width: number;
    height: number;
}

export type Size = Pick<Box, "width" | "height">;

function readSeen(): string[] {
    try {
        const seen: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");

        return Array.isArray(seen) ? seen.filter(id => typeof id === "string") : [];
    } catch {
        return [];
    }
}

export const isTutorialSeen = (id: string) => readSeen().includes(id);

export function markTutorialSeen(id: string) {
    try {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), id])]));
    } catch {
        // Sin almacenamiento, se volverá a mostrar.
    }
}

/** La parte de un elemento que se ve en la ventana, con un margen alrededor. */
export function clipBox({ left, top, width, height }: Box, viewport: Size, padding = 6): Box {
    const x = Math.max(2, left - padding);
    const y = Math.max(2, top - padding);

    return {
        left: x,
        top: y,
        width: Math.max(0, Math.min(viewport.width - 2, left + width + padding) - x),
        height: Math.max(0, Math.min(viewport.height - 2, top + height + padding) - y)
    };
}

/**
 * Dónde va la tarjeta: centrada si no señala nada; si no, debajo, encima, a la derecha o a la izquierda, lo primero en lo que
 * quepa. Si el elemento ocupa casi toda la ventana, encima de él, abajo.
 */
export function placeCard(target: Box | null, card: Size, viewport: Size): { left: number; top: number } {
    const clamp = (value: number, size: number, available: number) =>
        Math.max(MARGIN, Math.min(value, available - size - MARGIN));
    const fits = (start: number, size: number, available: number) => start >= MARGIN && start + size <= available - MARGIN;
    const middle = (viewport.width - card.width) / 2;

    if (!target) {
        return {
            left: clamp(middle, card.width, viewport.width),
            top: clamp((viewport.height - card.height) / 2, card.height, viewport.height)
        };
    }

    const left = clamp(target.left + (target.width - card.width) / 2, card.width, viewport.width);
    const top = clamp(target.top + (target.height - card.height) / 2, card.height, viewport.height);

    for (const y of [target.top + target.height + GAP, target.top - card.height - GAP]) {
        if (fits(y, card.height, viewport.height)) return { left, top: y };
    }

    for (const x of [target.left + target.width + GAP, target.left - card.width - GAP]) {
        if (fits(x, card.width, viewport.width)) return { left: x, top };
    }

    return { left: clamp(middle, card.width, viewport.width), top: clamp(viewport.height, card.height, viewport.height) };
}
