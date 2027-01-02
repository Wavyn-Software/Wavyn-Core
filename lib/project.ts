// lib/project.ts

import { getLocale } from "../i18n";

/** Los repositorios de las aplicaciones en GitHub. */
export type ProjectRepository = "Wavyn-APP" | "Wavyn-Moderation" | "Wavyn-Droid";

export const repositoryUrl = (repository: ProjectRepository) => `https://github.com/Wavyn-Software/${repository}`;

export const licenseUrl = (repository: ProjectRepository) => `${repositoryUrl(repository)}/blob/main/LICENSE`;

const getLanguage = () => (getLocale().startsWith("es") ? "es" : "en");

/** Una página de la web, en el idioma de la aplicación. */
export const webUrl = (page: "privacy" | "terms") => `https://wavyn-software.github.io/${getLanguage()}/${page}/`;

/**
 * El formulario de GitHub en el idioma de la aplicación (.github/ISSUE_TEMPLATE de cada repositorio, en español y en
 * inglés), con la versión ya puesta.
 */
export function issueUrl(repository: ProjectRepository, kind: "bug" | "suggestion", version: string) {
    const params = new URLSearchParams({ template: `${kind}_${getLanguage()}.yml`, version });

    return `${repositoryUrl(repository)}/issues/new?${params}`;
}
