// hooks/useSavedState.ts

import { type Dispatch, type SetStateAction, useEffect, useState } from "react";

import { readSaved, writeSaved } from "../lib/savedState";

/**
 * `useState` que se guarda en este equipo: al volver a abrir la aplicación, sigue lo que se eligió. Lo guardado puede ser
 * de otra versión: si `isValid` lo rechaza, se empieza por `initial`. La clave no cambia mientras se usa.
 */
export default function useSavedState<T>(
    key: string,
    initial: T,
    isValid: (value: unknown) => value is T
): [T, Dispatch<SetStateAction<T>>] {
    const [value, setValue] = useState(() => readSaved(key, initial, isValid));

    useEffect(() => writeSaved(key, value), [key, value]);

    return [value, setValue];
}
