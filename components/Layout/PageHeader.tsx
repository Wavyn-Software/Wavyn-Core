// components/Layout/PageHeader.tsx

import { House } from "lucide-react";
import { Link } from "react-router";
import type { ReactNode } from "react";

import useTranslation from "../../i18n/useTranslation";
import type { TutorialDefinition } from "../Tutorial/steps";
import Tutorial from "../Tutorial/Tutorial";

interface Props {
    title: string;
    subtitle?: string;
    /** Al lado del título; en pantallas estrechas, en el margen derecho de su fila. */
    titleExtra?: ReactNode;
    actions?: ReactNode;
    actionsClassName?: string;
    /** El tutorial de la página: se abre la primera vez y se repite con su botón. */
    tutorial?: TutorialDefinition;
    /** false mientras la página carga lo que señala el tutorial. */
    tutorialReady?: boolean;
}

/**
 * Cabecera de las páginas principales con enlace de vuelta al inicio.
 */
export default function PageHeader({
    title,
    subtitle,
    titleExtra,
    actions,
    actionsClassName,
    tutorial,
    tutorialReady
}: Readonly<Props>) {
    const { t } = useTranslation();

    return (
        <header className="page-header">
            <div className="page-header__main">
                <Link
                    to="/"
                    className="page-header__home"
                >
                    <House size={16} />
                    {t("common.home")}
                </Link>

                <div>
                    <h1 className="page-header__title">{title}</h1>

                    {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
                </div>

                {titleExtra}
            </div>

            {(actions || tutorial) && (
                <div className={`page-header__actions ${actionsClassName ?? ""}`}>
                    {actions}

                    {tutorial && (
                        <Tutorial
                            tutorial={tutorial}
                            ready={tutorialReady}
                        />
                    )}
                </div>
            )}
        </header>
    );
}
