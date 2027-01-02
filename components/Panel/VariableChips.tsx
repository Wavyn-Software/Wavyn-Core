// components/Panel/VariableChips.tsx

import type { RefObject } from "react";

import useTooltip from "../../hooks/useTooltip";

interface Props {
    /** Con sus llaves: «{dd}». */
    variables: readonly string[];
    /** Lo que se cuenta de cada una al pasar por encima (p. ej. lo que sale ahora). */
    describe: (variable: string) => string;
    /** El campo del formato: al pulsar una se escribe en él, donde esté el cursor o, si no se está escribiendo, al final. */
    inputRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
    onChange: (value: string) => void;
}

/** Las variables que se pueden escribir en un campo, debajo de él. */
export default function VariableChips({ variables, describe, inputRef, onChange }: Readonly<Props>) {
    const tooltip = useTooltip();

    function insert(variable: string) {
        const input = inputRef.current;

        if (!input) return;

        const writing = document.activeElement === input;
        const start = (writing && input.selectionStart) || (writing ? 0 : input.value.length);
        const end = writing ? (input.selectionEnd ?? start) : start;

        onChange(input.value.slice(0, start) + variable + input.value.slice(end));

        // Con el valor ya cambiado, el cursor queda detrás de ella
        requestAnimationFrame(() => {
            input.focus();
            input.setSelectionRange(start + variable.length, start + variable.length);
        });
    }

    return (
        <>
            <div className="panel-chips">
                {variables.map(variable => (
                    <button
                        key={variable}
                        type="button"
                        {...tooltip.anchor(`${variable} → ${describe(variable)}`)}
                        // Sin quitar el cursor del campo
                        onMouseDown={event => event.preventDefault()}
                        onClick={() => insert(variable)}
                    >
                        {variable}
                    </button>
                ))}
            </div>

            {tooltip.portal}
        </>
    );
}
