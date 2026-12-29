// components/Update/VersionBadge.tsx

import { RotateCwClock } from "lucide-react";
import { Link } from "react-router";

import useTranslation from "../../i18n/useTranslation";

interface Props {
    version: string;
    /** La nueva, si la hay. */
    available: string | null;
}

/** La versión instalada, en la cabecera del inicio, y la nueva si la hay. */
export default function VersionBadge({ version, available }: Readonly<Props>) {
    const { t } = useTranslation();

    return (
        <>
            <Link
                to="/changelog"
                className="version-badge"
                title={t("update.seeAllChanges")}
            >
                v{version}
            </Link>

            {available && (
                <Link
                    to="/update"
                    className="version-badge version-badge--update"
                >
                    <RotateCwClock size={13} />
                    {t("update.updateTo", { version: available })}
                </Link>
            )}
        </>
    );
}
