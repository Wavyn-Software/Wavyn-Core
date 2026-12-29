// lib/savedState.ts

/** Lo guardado con esa clave en este equipo, o `initial` si no hay nada o no vale. */
export function readSaved<T>(key: string, initial: T, isValid: (value: unknown) => value is T): T {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");

        return isValid(saved) ? saved : initial;
    } catch {
        return initial;
    }
}

export function writeSaved(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Sin almacenamiento: vale hasta cerrar la página.
    }
}

/** Comprueba un objeto con un sí o un no para cada una de esas claves. */
export const isFlags =
    <Key extends string>(keys: readonly Key[]) =>
    (value: unknown): value is Record<Key, boolean> =>
        typeof value === "object" &&
        value !== null &&
        keys.every(key => typeof (value as Record<string, unknown>)[key] === "boolean");

/** Comprueba que sea uno de esos valores. */
export const isOneOf =
    <T>(values: readonly T[]) =>
    (value: unknown): value is T =>
        (values as readonly unknown[]).includes(value);
