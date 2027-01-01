// components/Update/ChangelogComponent.tsx

import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, type LucideIcon, PackageOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import useTranslation from "../../i18n/useTranslation";
import {
    type ChangelogEntry,
    type ChangelogSeries,
    changelogText,
    fetchChangelogIndex,
    fetchChangelogSeries
} from "../../lib/changelog";
import Skeleton, { SkeletonList } from "../ui/Skeleton";
import ChangelogDataComponent from "./ChangelogDataComponent";

// Ancho por defecto de .changelog-tab (se mide el real) y gap de .changelog-tabs.
const TAB_WIDTH = 88;
const TAB_GAP = 4;

const DATE: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };

function getVersionType(type: ChangelogEntry["type"]) {
    switch (type) {
        case "major":
            return "Major";

        case "minor":
            return "Minor";

        case "patch":
            return "Patch";
    }
}

interface PageButtonProps {
    icon: LucideIcon;
    label: string;
    disabled: boolean;
    onClick: () => void;
}

function PageButton({ icon: Icon, label, disabled, onClick }: Readonly<PageButtonProps>) {
    return (
        <button
            type="button"
            className="changelog-page-button"
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={onClick}
        >
            <Icon size={15} />
        </button>
    );
}

export default function ChangelogComponent() {
    const { t, formatDate } = useTranslation();

    const [isLoading, setIsLoading] = useState(true);
    const [series, setSeries] = useState<ChangelogSeries[]>([]);
    /** Las versiones de cada serie ya abierta. */
    const [entries, setEntries] = useState<Record<string, ChangelogEntry[]>>({});
    const [failed, setFailed] = useState<string | null>(null);

    const [currentPage, setCurrentPage] = useState(0);
    const [versionsPerPage, setVersionsPerPage] = useState(8);

    const tabsRef = useRef<HTMLDivElement>(null);

    /*
     * Solo se muestran las versiones que caben en la barra de pestañas;
     * el resto se alcanza con la paginación (sin scroll horizontal).
     */
    useEffect(() => {
        const tabs = tabsRef.current;

        if (!tabs) {
            return;
        }

        const observer = new ResizeObserver(([entry]) => {
            const width = entry.contentRect.width;

            const tabWidth = (tabs.firstElementChild as HTMLElement | null)?.offsetWidth || TAB_WIDTH;

            setVersionsPerPage(Math.max(1, Math.floor((width + TAB_GAP) / (tabWidth + TAB_GAP))));
        });

        observer.observe(tabs);

        return () => observer.disconnect();
    }, [isLoading]);

    const totalPages = Math.max(1, Math.ceil(series.length / versionsPerPage));

    const visibleSeries = series.slice(currentPage * versionsPerPage, (currentPage + 1) * versionsPerPage);

    const [activeVersion, setActiveVersion] = useState("");

    const activeSeries = series.find(({ name }) => name === activeVersion);
    const activeEntries = entries[activeVersion] ?? [];
    const loadingSeries = activeVersion !== "" && !entries[activeVersion] && failed !== activeVersion;

    /** Si antes falló, lo vuelve a intentar. */
    const openSeries = (name: string) => {
        setFailed(null);
        setActiveVersion(name);
    };

    useEffect(() => {
        fetchChangelogIndex()
            .then(index => {
                setSeries(index);
                setActiveVersion(index[0]?.name ?? "");
            })
            .catch(error => console.error("❌ Error obteniendo el changelog:", error))
            .finally(() => setIsLoading(false));
    }, []);

    // Cada serie se pide al abrir su pestaña, una sola vez
    useEffect(() => {
        if (!loadingSeries) return;

        let active = true;

        fetchChangelogSeries(activeVersion)
            .then(loaded => {
                if (active) setEntries(current => ({ ...current, [activeVersion]: loaded }));
            })
            .catch(error => {
                console.error("❌ Error obteniendo el changelog:", error);
                if (active) setFailed(activeVersion);
            });

        return () => {
            active = false;
        };
    }, [activeVersion, loadingSeries]);

    useEffect(() => {
        setCurrentPage(page => Math.min(page, Math.max(0, totalPages - 1)));
    }, [totalPages]);

    return (
        <section className="changelog">
            {isLoading ? (
                <div
                    className="changelog-skeleton"
                    role="status"
                    aria-label={t("changelog.loading")}
                >
                    <Skeleton height={34} />

                    <Skeleton
                        width={160}
                        height={20}
                    />

                    <SkeletonList
                        count={2}
                        height={140}
                    />
                </div>
            ) : (
                <>
                    {/* Tabs */}
                    <div className="changelog-tabs-wrapper">
                        <div className="changelog-tabs-pagination">
                            <div className="changelog-tabs-pagination-buttons">
                                <PageButton
                                    icon={ChevronsLeft}
                                    label={t("pagination.first")}
                                    disabled={currentPage === 0}
                                    onClick={() => setCurrentPage(0)}
                                />

                                <PageButton
                                    icon={ChevronLeft}
                                    label={t("pagination.previous")}
                                    disabled={currentPage === 0}
                                    onClick={() => setCurrentPage(page => Math.max(0, page - 1))}
                                />
                            </div>

                            <div
                                ref={tabsRef}
                                className="changelog-tabs"
                                role="tablist"
                                aria-label={t("changelog.versions")}
                            >
                                {visibleSeries.map(({ name, versions }) => (
                                    <button
                                        key={name}
                                        type="button"
                                        role="tab"
                                        aria-selected={activeVersion === name}
                                        className={`changelog-tab ${activeVersion === name ? "changelog-tab--active" : ""}`}
                                        onClick={() => openSeries(name)}
                                    >
                                        <span>v{name}</span>
                                        <small>{versions}</small>
                                    </button>
                                ))}
                            </div>

                            <div className="changelog-tabs-pagination-buttons">
                                <PageButton
                                    icon={ChevronRight}
                                    label={t("pagination.next")}
                                    disabled={currentPage >= totalPages - 1}
                                    onClick={() => setCurrentPage(page => Math.min(totalPages - 1, page + 1))}
                                />

                                <PageButton
                                    icon={ChevronsRight}
                                    label={t("pagination.last")}
                                    disabled={currentPage >= totalPages - 1}
                                    onClick={() => setCurrentPage(totalPages - 1)}
                                />
                            </div>
                        </div>
                    </div>
                    {/* Contenido */}
                    <div className="changelog-content">
                        <div className="changelog-version-header">
                            <div className="changelog-version-title">
                                <span>{t("changelog.version")}</span>

                                <h3>v{activeVersion}</h3>
                            </div>

                            <span className="changelog-version-count">
                                {t("changelog.changes", { count: activeSeries?.versions ?? 0 })}
                            </span>
                        </div>

                        <div className="changelog-list">
                            {loadingSeries && (
                                <SkeletonList
                                    count={2}
                                    height={140}
                                />
                            )}

                            {activeEntries.map(entry => (
                                <article
                                    key={`${entry.version}-${entry.date}`}
                                    className="changelog-entry"
                                >
                                    <div className="changelog-entry-marker">
                                        <div />
                                    </div>

                                    <div className="changelog-entry-content">
                                        <div className="changelog-entry-top">
                                            <div className="changelog-entry-version">
                                                <span>v{entry.version.replace(/^v/, "")}</span>

                                                <span className={`changelog-entry-type changelog-entry-type--${entry.type}`}>
                                                    {getVersionType(entry.type)}
                                                </span>
                                            </div>

                                            <time className="changelog-entry-date">
                                                <CalendarDays size={13} />
                                                {formatDate(new Date(`${entry.date}T00:00:00`), DATE)}
                                            </time>
                                        </div>

                                        <div className="changelog-entry-description">
                                            <ChangelogDataComponent message={changelogText(entry)} />
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {activeEntries.length === 0 && !loadingSeries && (
                            <div className="changelog-empty">
                                <PackageOpen size={28} />

                                <strong>{t("changelog.empty")}</strong>

                                <span>{t("changelog.emptyDescription")}</span>
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
