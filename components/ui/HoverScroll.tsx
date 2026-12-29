// components/ui/HoverScroll.tsx

import { type ReactNode, useEffect, useRef } from "react";

interface Props {
    className?: string;
    label: string;
    children: ReactNode;
}

/** A cada lado, donde ya se está en el principio o en el final: así se llega sin apurar el borde. */
const EDGE = 40;

/** Lo que avanza en cada fotograma hacia donde está el ratón. */
const EASE = 0.18;

/** Dónde queda la fila con el ratón en `x`: al principio a la izquierda y al final a la derecha. */
function scrollFor(x: number, width: number, max: number) {
    const edge = Math.min(EDGE, width / 4);

    return Math.min(1, Math.max(0, (x - edge) / (width - edge * 2))) * max;
}

/**
 * Una fila que no cabe a lo ancho, sin barra: se desliza al mover el ratón por encima, con la rueda y, en una pantalla
 * táctil, con el dedo.
 */
export default function HoverScroll({ className, label, children }: Readonly<Props>) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const row = ref.current;
        if (!row) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let target: number | null = null;
        let frame = 0;

        const step = () => {
            frame = 0;
            if (target === null) return;

            const left = target - row.scrollLeft;
            // El navegador puede redondear la posición: si queda poco, se termina de una vez
            if (reduced || Math.abs(left) < 3) {
                row.scrollLeft = target;
                target = null;
                return;
            }

            row.scrollLeft += Math.sign(left) * Math.max(1, Math.abs(left) * EASE);
            frame = requestAnimationFrame(step);
        };

        const stop = () => {
            target = null;
        };

        const onPointerMove = (event: PointerEvent) => {
            // Con el dedo ya se desliza solo
            if (event.pointerType !== "mouse") return;

            const { left, width } = row.getBoundingClientRect();
            target = scrollFor(event.clientX - left, width, row.scrollWidth - row.clientWidth);
            if (!frame) frame = requestAnimationFrame(step);
        };

        const onWheel = (event: WheelEvent) => {
            if (row.scrollWidth <= row.clientWidth) return;

            event.preventDefault();
            stop();
            row.scrollLeft += event.deltaY || event.deltaX;
        };

        row.addEventListener("pointermove", onPointerMove);
        row.addEventListener("pointerleave", stop);
        // React los registra como pasivos: no dejaría evitar que se desplace lo de debajo
        row.addEventListener("wheel", onWheel, { passive: false });

        return () => {
            cancelAnimationFrame(frame);
            row.removeEventListener("pointermove", onPointerMove);
            row.removeEventListener("pointerleave", stop);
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
