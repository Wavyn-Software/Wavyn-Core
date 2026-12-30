// components/Update/ProjectLinks.tsx

import { Bug, ExternalLink, Lightbulb } from "lucide-react";
import { siGithub } from "simple-icons";

import useTranslation from "../../i18n/useTranslation";
import { issueUrl, type ProjectRepository, repositoryUrl } from "../../lib/project";
import SimpleIconComponent from "../Icons/SimpleIconComponent";

interface Props {
    repository: ProjectRepository;
    version: string;
}

/** El proyecto en GitHub y los formularios para avisar de un error o sugerir algo, en los ajustes de las aplicaciones. */
export default function ProjectLinks({ repository, version }: Readonly<Props>) {
    const { t } = useTranslation();

    const links = [
        {
            href: issueUrl(repository, "bug", version),
            icon: <Bug size={17} />,
            title: t("project.reportBug"),
            description: t("project.reportBugDescription")
        },
        {
            href: issueUrl(repository, "suggestion", version),
            icon: <Lightbulb size={17} />,
            title: t("project.suggest"),
            description: t("project.suggestDescription")
        },
        {
            href: repositoryUrl(repository),
            icon: (
                <SimpleIconComponent
                    icon={siGithub}
                    color="currentColor"
                    size={17}
                />
            ),
            title: t("project.github"),
            description: t("project.githubDescription")
        }
    ];

    return (
        <nav
            className="update-links"
            aria-label={t("project.title")}
        >
            {links.map(({ href, icon, title, description }) => (
                <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="update-links__item"
                >
                    <span className="update-links__icon">{icon}</span>

                    <span className="update-links__text">
                        <strong>{title}</strong>
                        <small>{description}</small>
                    </span>

                    <ExternalLink size={15} />
                </a>
            ))}
        </nav>
    );
}
