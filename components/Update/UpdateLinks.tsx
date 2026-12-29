// components/Update/UpdateLinks.tsx

import { ChevronRight, ListClock, RotateCwClock } from "lucide-react";
import { Link } from "react-router";

import useTranslation from "../../i18n/useTranslation";

interface Props {
    version: string;
    /** La nueva, si la hay. */
    available?: string | null;
}

/** Los accesos a la actualización y al changelog, en los ajustes de las aplicaciones. */
export default function UpdateLinks({ version, available }: Readonly<Props>) {
    const { t } = useTranslation();

    const links = [
        {
            to: "/update",
            icon: RotateCwClock,
            title: t("update.title"),
            description: available ? t("update.newVersionAvailable") : t("update.checkAndManageTheApplicationVersion"),
            version: available ?? version
        },
        {
            to: "/changelog",
            icon: ListClock,
            title: "Changelog",
            description: t("update.changelogDescription"),
            version: null
        }
    ];

    return (
        <nav className="update-links">
            {links.map(({ to, icon: Icon, title, description, version: shown }) => (
                <Link
                    key={to}
                    to={to}
                    className="update-links__item"
                >
                    <span className="update-links__icon">
                        <Icon size={17} />
                    </span>

                    <span className="update-links__text">
                        <strong>{title}</strong>
                        <small>{description}</small>
                    </span>

                    {shown && (
                        <span className={`version-badge ${available ? "version-badge--update" : ""}`}>v{shown}</span>
                    )}

                    <ChevronRight size={16} />
                </Link>
            ))}
        </nav>
    );
}
