// lib/changelog.ts

import { type Locale, getLocale } from "../i18n";

/** Una versión del changelog. */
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

/** Las versiones que comparten los dos primeros números: 1.9.0, 1.9.1... */
export interface ChangelogSeries {
    /** `1.9` */
    name: string;
    /** Cuántas versiones tiene. */
    versions: number;
    latest: string;
    /** AAAA-MM-DD, la de la última versión. */
    date: string;
}

async function fetchJson<T>(path: string): Promise<T> {
    const response = await fetch(`/api/changelog/${path}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    return (await response.json()) as T;
}

/** Las series, de la más nueva a la más antigua. */
export const fetchChangelogIndex = async () => (await fetchJson<{ series: ChangelogSeries[] }>("index")).series;

/** Las versiones de una serie (`1.9`). */
export const fetchChangelogSeries = (name: string) => fetchJson<ChangelogEntry[]>(name);

/** Una versión o, sin indicarla, la última publicada. */
export async function fetchChangelogVersion(version?: string | null) {
    const wanted = version ?? (await fetchChangelogIndex())[0]?.latest;

    return wanted ? fetchJson<ChangelogEntry>(wanted.replace(/^v/, "")) : null;
}
