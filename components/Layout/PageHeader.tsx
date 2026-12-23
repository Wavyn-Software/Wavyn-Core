// components/Layout/PageHeader.tsx

import { House } from "lucide-react";
import { Link } from "react-router";
import type { ReactNode } from "react";

interface Props {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    actionsClassName?: string;
}

/**
 * Cabecera de las páginas principales con enlace de vuelta al inicio.
 */
export default function PageHeader({ title, subtitle, actions, actionsClassName }: Readonly<Props>) {
    return (
        <header className="page-header">
            <div className="page-header__main">
                <Link
                    to="/"
                    className="page-header__home"
                >
                    <House size={16} />
                    Inicio
                </Link>

                <div>
                    <h1 className="page-header__title">{title}</h1>

                    {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
                </div>
            </div>

            {actions && <div className={`page-header__actions ${actionsClassName ?? ""}`}>{actions}</div>}
        </header>
    );
}
