// components/Update/LegalLinks.tsx

import { ExternalLink, FileText, Scale, ShieldCheck } from "lucide-react";

import useTranslation from "../../i18n/useTranslation";
import { licenseUrl, type ProjectRepository, webUrl } from "../../lib/project";

interface Props {
    repository: ProjectRepository;
}

/** La privacidad, los términos y la licencia, en los ajustes de las aplicaciones. Se abren en el navegador. */
export default function LegalLinks({ repository }: Readonly<Props>) {
    const { t } = useTranslation();

    const links = [
        {
            href: webUrl("privacy"),
            icon: ShieldCheck,
            title: t("legal.privacy"),
            description: t("legal.privacyDescription")
        },
        {
            href: webUrl("terms"),
            icon: FileText,
            title: t("legal.terms"),
            description: t("legal.termsDescription")
        },
        {
            href: licenseUrl(repository),
            icon: Scale,
            title: t("legal.license"),
            description: t("legal.licenseDescription")
        }
    ];

    return (
        <nav
            className="update-links"
            aria-label={t("legal.title")}
        >
            {links.map(({ href, icon: Icon, title, description }) => (
                <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="update-links__item"
                >
                    <span className="update-links__icon">
                        <Icon size={17} />
                    </span>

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
