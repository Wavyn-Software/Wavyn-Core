// i18n/index.ts

import enCore from "./locales/en/core.json" with { type: "json" };
import enDroid from "./locales/en/wavyn-droid.json" with { type: "json" };
import enApp from "./locales/en/wavyn-app.json" with { type: "json" };
import enModeration from "./locales/en/wavyn-moderation.json" with { type: "json" };
import esCore from "./locales/es/core.json" with { type: "json" };
import esDroid from "./locales/es/wavyn-droid.json" with { type: "json" };
import esApp from "./locales/es/wavyn-app.json" with { type: "json" };
import esModeration from "./locales/es/wavyn-moderation.json" with { type: "json" };

/*
 * Las traducciones de todas las aplicaciones: el sistema es este, sin copiarlo en ellas. Los textos están en
 * `locales/<idioma>`, un archivo para los comunes (core.json) y uno por app (wavyn-app.json, con las claves `app.*`;
 * wavyn-moderation.json, con `moderation.*`, y wavyn-droid.json, con `droid.*`). El español es el idioma de partida: define las claves y es lo que se muestra si a otro idioma le falta un texto.
 *
 * En un componente, `useTranslation()` (useTranslation.ts), que lo vuelve a pintar al cambiar de idioma. Fuera de React, `t`.
 */

const es = { ...esCore, ...esApp, ...esModeration, ...esDroid };
const en = { ...enCore, ...enApp, ...enModeration, ...enDroid };

type RawKey = keyof typeof es;

/** Las claves de los textos. Las que tienen plural (`x_one` y `x_other`) se piden por `x`, con `count`. */
export type MessageKey = RawKey extends infer Key
    ? Key extends `${infer Base}_one` | `${infer Base}_other`
        ? Base
        : Key
    : never;

export type MessageParams = Record<string, string | number>;

/** Los idiomas: su nombre, para elegirlo, y el formato de sus fechas y números. */
export const LOCALES = {
    es: { name: "Español", format: "es-ES" },
    en: { name: "English", format: "en-US" }
} as const;

export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = "es";

const MESSAGES: Record<Locale, Partial<Record<RawKey, string>>> = { es, en };

/** El de partida es el de la página: la app de escritorio la sirve ya con el idioma elegido en `<html lang>`. */
let locale: Locale = typeof document === "undefined" ? DEFAULT_LOCALE : resolveLocale(document.documentElement.lang);

const listeners = new Set<() => void>();

export function getLocale() {
    return locale;
}

/** Cambia el idioma de la página, al momento. No lo guarda: lo hace cada app con sus ajustes. */
export function setLocale(next: Locale) {
    if (typeof document !== "undefined") document.documentElement.lang = next;

    if (next === locale) return;

    locale = next;

    for (const listener of listeners) listener();
}

/** Avisa cuando cambia el idioma. Devuelve cómo dejar de escuchar. */
export function subscribeLocale(listener: () => void) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

/** El primer idioma disponible de los indicados («en-GB» vale para «en»), o el español. */
export function resolveLocale(candidates: string | null | undefined | readonly string[]): Locale {
    for (const candidate of typeof candidates === "string" ? [candidates] : (candidates ?? [])) {
        const language = candidate.toLowerCase().split(/[-_]/)[0];

        if (Object.hasOwn(LOCALES, language)) return language as Locale;
    }

    return DEFAULT_LOCALE;
}

function message(key: string, from: Locale, count: unknown) {
    const messages = MESSAGES[from] as Record<string, string | undefined>;

    if (typeof count !== "number") return messages[key];

    const plural = new Intl.PluralRules(LOCALES[from].format).select(count);

    return messages[`${key}_${plural}`] ?? messages[`${key}_other`] ?? messages[key];
}

/** El texto en el idioma actual, con sus `{datos}`. Los números salen con el formato del idioma. */
export function t(key: MessageKey, params: MessageParams = {}): string {
    const text = message(key, locale, params.count) ?? message(key, DEFAULT_LOCALE, params.count) ?? key;

    return text.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
        const value = Object.hasOwn(params, name) ? params[name] : placeholder;

        return typeof value === "number" ? formatNumber(value) : value;
    });
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();

export function formatDate(date: Date | number, options: Intl.DateTimeFormatOptions) {
    const key = `${locale}:${JSON.stringify(options)}`;
    let format = dateFormats.get(key);

    if (!format) {
        format = new Intl.DateTimeFormat(LOCALES[locale].format, options);
        dateFormats.set(key, format);
    }

    return format.format(date);
}

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}) {
    const key = `${locale}:${JSON.stringify(options)}`;
    let format = numberFormats.get(key);

    if (!format) {
        format = new Intl.NumberFormat(LOCALES[locale].format, options);
        numberFormats.set(key, format);
    }

    return format.format(value);
}
