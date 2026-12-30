// lib/project.ts

import { getLocale } from "../i18n";

/** Los repositorios de las aplicaciones en GitHub. */
export type ProjectRepository = "Wavyn-APP" | "Wavyn-Moderation" | "Wavyn-Droid";

export const repositoryUrl = (repository: ProjectRepository) => `https://github.com/Wavyn-Software/${repository}`;

/**
 * El formulario de GitHub en el idioma de la aplicación (.github/ISSUE_TEMPLATE de cada repositorio, en español y en
 * inglés), con la versión ya puesta.
 */
export function issueUrl(repository: ProjectRepository, kind: "bug" | "suggestion", version: string) {
    const language = getLocale().startsWith("es") ? "es" : "en";
    const params = new URLSearchParams({ template: `${kind}_${language}.yml`, version });

    return `${repositoryUrl(repository)}/issues/new?${params}`;
}
