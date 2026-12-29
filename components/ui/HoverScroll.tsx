// components/ui/HoverScroll.tsx

import { type ReactNode, useEffect, useRef } from "react";

interface Props {
    className?: string;
    label: string;
    children: ReactNode;
}

/** Lo que se desliza por cada píxel que se mueve el ratón. */
const MOUSE_SPEED = 0.45;

/** Lo que se desliza por cada píxel de la rueda. */
const WHEEL_SPEED = 0.6;

/** Lo que tarda en acercarse a su sitio, en ms: cuanto más, más suave. */
const SMOOTHNESS = 160;

/**
 * Una fila que no cabe a lo ancho, sin barra: se desliza poco a poco hacia donde se mueve el ratón por encima, con la
 * rueda y, en una pantalla táctil, con el dedo.
 */
export default function HoverScroll({ className, label, children }: Readonly<Props>) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const row = ref.current;
        if (!row) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        /** Hacia dónde va, y dónde está (el navegador redondea scrollLeft). Null, quieta. */
        let target: number | null = null;
        let position = 0;
        let last = 0;
        let frame = 0;

        const step = (now: number) => {
            if (target === null) return;

            const elapsed = Math.min(now - last, 50);
            last = now;
            position += (target - position) * (reduced ? 1 : 1 - Math.exp(-elapsed / SMOOTHNESS));

            if (Math.abs(target - position) < 0.5) {
                row.scrollLeft = target;
                target = null;
                return;
            }

            row.scrollLeft = position;
            frame = requestAnimationFrame(step);
        };

        const slide = (distance: number) => {
            const max = row.scrollWidth - row.clientWidth;
            if (max <= 0 || distance === 0) return;

            if (target === null) {
                position = row.scrollLeft;
                target = position;
                last = performance.now();
                frame = requestAnimationFrame(step);
            }

            target = Math.min(max, Math.max(0, target + distance));
        };

        const onPointerMove = (event: PointerEvent) => {
            // Con el dedo ya se desliza solo
            if (event.pointerType === "mouse") slide(event.movementX * MOUSE_SPEED);
        };

        const onWheel = (event: WheelEvent) => {
            if (row.scrollWidth <= row.clientWidth) return;

            event.preventDefault();
            slide((event.deltaY || event.deltaX) * WHEEL_SPEED);
        };

        row.addEventListener("pointermove", onPointerMove);
        // React los registra como pasivos: no dejaría evitar que se desplace lo de debajo
        row.addEventListener("wheel", onWheel, { passive: false });

        return () => {
            cancelAnimationFrame(frame);
            row.removeEventListener("pointermove", onPointerMove);
            row.removeEventListener("wheel", onWheel);
        };
    }, []);

    return (
        <div
            ref={ref}
            className={className}
            role="group"
            aria-label={label}
        >
            {children}
        </div>
    );
}
