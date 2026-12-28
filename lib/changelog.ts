// lib/changelog.ts

import { type Locale, getLocale } from "../i18n";

/** Una versión de CHANGELOG.json. */
export interface ChangelogEntry {
    version: string;
    type: "major" | "minor" | "patch";
    /** En español. Siempre es un texto: las versiones de las apps sin traducciones solo leen este campo. */
    description: string;
    /** AAAA-MM-DD */
    date: string;
    /** `description` en los demás idiomas. */
    translations?: Partial<Record<Locale, string>>;
}

/** Los cambios en el idioma actual, o en español si no están traducidos. */
export function changelogText(entry: ChangelogEntry, locale = getLocale()) {
    return entry.translations?.[locale]?.trim() || entry.description;
}
