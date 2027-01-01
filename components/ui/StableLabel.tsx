// components/ui/StableLabel.tsx

import type { ReactNode } from "react";

interface Props {
    /** Todo lo que puede poner el botón, siempre en el mismo orden. */
    options: ReactNode[];
    /** El de delante del texto. */
    icon?: ReactNode;
    /** La posición del que se ve. */
    current: number;
}

/**
 * El texto de un botón que cambia (Pausar y Reanudar, Guardar y Guardando...). Ocupa siempre lo que el más largo, para que
 * el botón no cambie de tamaño ni mueva lo que tiene al lado. Con `icon`, el icono va junto a su texto, no al borde.
 */
export default function StableLabel({ options, icon, current }: Readonly<Props>) {
    return (
        <span className="stable-label">
            {options.map((option, index) => (
                <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: son siempre los mismos, en el mismo orden
                    key={index}
                    aria-hidden={index !== current}
                >
                    {icon}
                    {option}
                </span>
            ))}
        </span>
    );
}
