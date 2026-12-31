// components/Update/UpdatePage.tsx

import { CalendarDays, CheckCircle2, CircleCheck, Download, LoaderCircle, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import { formatNumber, t } from "../../i18n";
import { type ChangelogEntry, changelogText } from "../../lib/changelog";
import { compareVersions } from "../../lib/compareVersions";
import { useToast } from "../../toast/ToastContext";
import PageHeader from "../Layout/PageHeader";
import Skeleton from "../ui/Skeleton";
import ChangelogDataComponent from "./ChangelogDataComponent";

type VersionResponse = {
    version: string;
};

type VersionStatus = "checking" | "available" | "up-to-date" | "error";

type UpdateStatus = "idle" | "downloading" | "ready" | "installing" | "completed" | "error";

type UpdateInfo = {
    status: UpdateStatus;
    progress: number;
    downloaded: number;
    total: number;
    installerPath?: string;
    /** La versión descargada, si se sabe. */
    version?: string;
    error?: string;
};

const INITIAL_UPDATE_STATUS: UpdateInfo = {
    status: "idle",
    progress: 0,
    downloaded: 0,
    total: 0
};

/** Cada cuánto se mira si la aplicación ya responde, tras instalar una actualización. */
const REOPEN_POLL_MS = 1000;

/** Cada cuánto se mira si la aplicación ha empezado a descargarla por su cuenta. */
const FOLLOW_POLL_MS = 2000;

function InfoRow({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
    return (
        <div className="update-info-row">
            <div className="update-info-row-content">
                <span className="update-info-row-label">{label}</span>

                <span className="update-info-row-value">{children}</span>
            </div>
        </div>
    );
}

interface Props {
    /** El nombre de la aplicación: Wavyn - APP. */
    app: string;
    currentVersion: string;
    /** La versión que acaba de avisar el servidor, si la página lo escucha. */
    announcedVersion?: string | null;
    /** Justo antes de pedir la instalación, que cierra la aplicación. */
    onInstall?: () => void;
}

/** La página de actualización de las aplicaciones: comprobar, descargar e instalar la última versión. */
export default function UpdatePage({ app, currentVersion, announcedVersion, onInstall }: Readonly<Props>) {
    const [changelog, setChangelog] = useState<ChangelogEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [latestVersion, setLatestVersion] = useState<string | null>(null);
    const [status, setStatus] = useState<VersionStatus>("checking");
    const [error, setError] = useState<string | null>(null);

    const [download, setUpdate] = useState<UpdateInfo>(INITIAL_UPDATE_STATUS);
    const [updating, setUpdating] = useState(false);

    // Lo descargado es de una versión anterior a la última: hay que descargar la nueva.
    const update =
        download.status === "ready" && download.version && latestVersion && download.version !== latestVersion
            ? INITIAL_UPDATE_STATUS
            : download;

    const toast = useToast();

    useEffect(() => {
        // ?updated=<versión>: la ventana que abre la aplicación al arrancar tras instalar una actualización. Se quita de
        // la dirección para que recargar no lo vuelva a avisar.
        const fromUrl = new URLSearchParams(window.location.search).get("updated");

        if (fromUrl !== null)
            window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);

        if (fromUrl === null) return;

        toast.success({
            title: t("update.applicationUpdated"),
            message: fromUrl ? t("update.updatedTo", { app, version: fromUrl }) : undefined
        });
    }, [app, toast]);

    useEffect(() => {
        if (!announcedVersion) return;

        setLatestVersion(announcedVersion);
        setStatus(compareVersions(currentVersion, announcedVersion) < 0 ? "available" : "up-to-date");
    }, [announcedVersion, currentVersion]);

    /*
     * Una sola petición con todo el changelog: el último cambio no depende de
     * que la comprobación de versión termine (si falla, se muestra el más reciente).
     */
    useEffect(() => {
        async function fetchChangelog() {
            try {
                const response = await fetch("/api/changelog", {
                    method: "GET",
                    cache: "no-store"
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const data = (await response.json()) as ChangelogEntry[];

                setChangelog(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("❌ Error obteniendo el changelog:", error);

                setChangelog([]);
            } finally {
                setIsLoading(false);
            }
        }

        void fetchChangelog();
    }, []);

    /** Cambios de la última versión disponible o, si no se conoce, los más recientes. */
    const latestChange = useMemo(() => {
        const normalize = (version: string) => version.replace(/^v/, "");

        return (
            (latestVersion && changelog.find(entry => normalize(entry.version) === normalize(latestVersion))) ||
            changelog[0] ||
            null
        );
    }, [changelog, latestVersion]);

    /** Comprueba la última versión publicada: al abrir la página y con "Buscar actualizaciones". */
    const checkLatestVersion = useCallback(async () => {
        try {
            setStatus("checking");
            setError(null);

            const response = await fetch("/api/update/version", {
                method: "GET",
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = (await response.json()) as VersionResponse;

            if (!data.version) {
                throw new Error(t("update.theResponseDoesntContainAVersion"));
            }

            setLatestVersion(data.version);

            const comparison = compareVersions(currentVersion, data.version);

            setStatus(comparison < 0 ? "available" : "up-to-date");
        } catch (error) {
            console.error("❌ Error comprobando versión:", error);

            setStatus("error");

            setError(error instanceof Error ? error.message : String(error));
        }
    }, [currentVersion]);

    useEffect(() => {
        void checkLatestVersion();
    }, [checkLatestVersion]);

    // La aplicación también descarga por su cuenta (los ajustes de las actualizaciones): se sigue lo que hace.
    useEffect(() => {
        if (status !== "available" || update.status !== "idle" || updating) return;

        let active = true;

        async function follow() {
            try {
                const response = await fetch("/api/update/status", { cache: "no-store" });

                if (!response.ok) return;

                const data = (await response.json()) as UpdateInfo;

                if (active && data.status !== "idle") setUpdate(data);
            } catch {
                // Se vuelve a mirar enseguida
            }
        }

        void follow();

        const interval = window.setInterval(() => void follow(), FOLLOW_POLL_MS);

        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, [status, update.status, updating]);

    useEffect(() => {
        if (update.status !== "downloading") {
            return;
        }

        const interval = window.setInterval(() => {
            void fetchUpdateStatus();
        }, 500);

        return () => {
            window.clearInterval(interval);
        };
    }, [update.status]);

    async function fetchUpdateStatus() {
        try {
            const response = await fetch("/api/update/status", {
                method: "GET",
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = (await response.json()) as UpdateInfo;

            setUpdate(data);

            if (data.status === "ready") {
                setUpdating(false);
            }
        } catch (error) {
            console.error("❌ Error obteniendo estado de actualización:", error);

            setUpdating(false);

            setUpdate(current => ({
                ...current,
                status: "error",
                error: error instanceof Error ? error.message : String(error)
            }));
        }
    }

    async function installUpdate() {
        try {
            setUpdate(current => ({
                ...current,
                status: "installing"
            }));

            onInstall?.();

            const response = await fetch("/api/update/install", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ version: latestVersion })
            });

            if (!response.ok) {
                const data = (await response.json().catch(() => null)) as { error?: unknown } | null;

                throw new Error(typeof data?.error === "string" ? data.error : `HTTP ${response.status}`);
            }

            // La instalación tiene su propia ventana (desktop/setup.rs) y la de la aplicación se cierra. Abierta en un
            // navegador, esta página sigue: se recarga cuando responde la nueva versión.
            const timer = window.setInterval(async () => {
                try {
                    const { version } = (await (await fetch("/api/update/current", { cache: "no-store" })).json()) as {
                        version?: string;
                    };

                    if (!version || version === currentVersion) return;

                    window.clearInterval(timer);
                    window.location.replace(`/update?updated=${encodeURIComponent(version)}`);
                } catch {
                    // Todavía no responde
                }
            }, REOPEN_POLL_MS);
        } catch (error) {
            console.error("❌ Error instalando actualización:", error);

            setUpdating(false);

            setUpdate(current => ({
                ...current,
                status: "error",
                error: error instanceof Error ? error.message : String(error)
            }));
        }
    }

    async function startUpdate() {
        if (updating) {
            return;
        }

        try {
            setUpdating(true);
            setError(null);

            // Mostramos inmediatamente el estado de descarga.
            setUpdate({
                status: "downloading",
                progress: 0,
                downloaded: 0,
                total: 0
            });

            const response = await fetch("/api/update", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ version: latestVersion })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = (await response.json()) as UpdateInfo;

            setUpdate(data);
        } catch (error) {
            console.error("❌ Error iniciando actualización:", error);

            setUpdating(false);

            setUpdate({
                status: "error",
                progress: 0,
                downloaded: 0,
                total: 0,
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }

    const isChecking = status === "checking";
    const updateAvailable = status === "available";
    const upToDate = status === "up-to-date";

    return (
        <main className="update-page">
            <PageHeader
                title={t("update.title")}
                subtitle={t("update.subtitle", { app })}
            />

            <div className="update-page-workspace">
                <section className="update-page-settings">
                    <div className="update-card-header">
                        <div className="update-card-header-icon">
                            <RefreshCw size={20} />
                        </div>

                        <div className="update-card-header-content">
                            <h2>{t("update.heading", { app })}</h2>

                            <p>{t("update.checkAndManageTheApplicationVersion")}</p>
                        </div>
                    </div>

                    <div className="update-card-body">
                        <div className="update-info">
                            <InfoRow label={t("update.installedVersion")}>v{currentVersion}</InfoRow>

                            <InfoRow label={t("update.latestVersion")}>
                                {isChecking ? (
                                    <Skeleton
                                        width={48}
                                        height={12}
                                    />
                                ) : latestVersion ? (
                                    `v${latestVersion}`
                                ) : (
                                    "—"
                                )}
                            </InfoRow>

                            <div className={`update-info-row update-info-row--status update-info-row--${status}`}>
                                <div className="update-info-row-status-icon">
                                    {isChecking && (
                                        <RefreshCw
                                            size={15}
                                            className="update-status-spinner"
                                        />
                                    )}

                                    {updateAvailable && <Sparkles size={15} />}

                                    {upToDate && <CheckCircle2 size={15} />}

                                    {status === "error" && <RefreshCw size={15} />}
                                </div>

                                <div className="update-info-row-content">
                                    <span className="update-info-row-label">{t("update.status")}</span>

                                    <span className="update-info-row-value">
                                        {isChecking && t("update.checkingVersion")}

                                        {updateAvailable && t("update.newVersionAvailable")}

                                        {upToDate && t("update.youAreUsingTheLatestVersion")}

                                        {status === "error" && t("update.couldntCheckTheVersion")}
                                    </span>
                                </div>
                            </div>

                            {error && <div className="update-error">{error}</div>}
                        </div>

                        {!updateAvailable && (
                            <div className="update-actions">
                                <button
                                    type="button"
                                    className="update-action"
                                    onClick={() => {
                                        void checkLatestVersion();
                                    }}
                                    disabled={isChecking}
                                >
                                    <RefreshCw
                                        size={14}
                                        className={isChecking ? "update-status-spinner" : undefined}
                                    />
                                    {isChecking ? t("update.checkingForUpdates") : t("update.checkForUpdates")}
                                </button>
                            </div>
                        )}

                        {updateAvailable && (
                            <div className="update-actions">
                                {update.status === "downloading" && (
                                    <div className="update-download-progress">
                                        <div className="update-download-progress-header">
                                            <div className="update-download-progress-label">
                                                <Download size={14} />

                                                <span>{t("update.downloadingUpdate")}</span>
                                            </div>

                                            <span>{Math.round(update.progress)}%</span>
                                        </div>

                                        <div
                                            className="update-download-progress-bar"
                                            role="progressbar"
                                            aria-label={t("update.updateDownload")}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={Math.round(update.progress)}
                                        >
                                            <div
                                                className="update-download-progress-bar-fill"
                                                style={{
                                                    width: `${Math.min(100, Math.max(0, update.progress))}%`
                                                }}
                                            />
                                        </div>

                                        {update.total > 0 && (
                                            <div className="update-download-progress-size">
                                                {formatNumber(update.downloaded / 1024 / 1024, {
                                                    minimumFractionDigits: 1,
                                                    maximumFractionDigits: 1
                                                })}{" "}
                                                MB /{" "}
                                                {formatNumber(update.total / 1024 / 1024, {
                                                    minimumFractionDigits: 1,
                                                    maximumFractionDigits: 1
                                                })}{" "}
                                                MB
                                            </div>
                                        )}
                                    </div>
                                )}

                                {update.status === "ready" && (
                                    <button
                                        type="button"
                                        className="update-action update-action--primary"
                                        onClick={() => {
                                            void installUpdate();
                                        }}
                                    >
                                        <CircleCheck size={14} />
                                        {t("update.installUpdate")}
                                    </button>
                                )}

                                {update.status === "installing" && (
                                    <button
                                        type="button"
                                        className="update-action update-action--primary"
                                        disabled
                                    >
                                        <LoaderCircle
                                            size={14}
                                            className="update-status-spinner"
                                        />
                                        {t("update.installingUpdate")}
                                    </button>
                                )}

                                {update.status === "idle" && (
                                    <button
                                        type="button"
                                        className="update-action update-action--primary"
                                        onClick={() => {
                                            void startUpdate();
                                        }}
                                        disabled={updating}
                                    >
                                        <Download size={14} />
                                        {t("update.downloadUpdate")}
                                    </button>
                                )}

                                {update.status === "error" && (
                                    <button
                                        type="button"
                                        className="update-action update-action--primary"
                                        onClick={() => {
                                            void startUpdate();
                                        }}
                                    >
                                        <RotateCcw size={14} />
                                        {t("update.retryDownload")}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                <section className="update-page-changelog">
                    <>
                        <div className="update-changelog-header">
                            <div className="update-changelog-header-icon">
                                <Sparkles size={18} />
                            </div>

                            <div className="update-changelog-header-content">
                                <h2>{t("update.latestChange")}</h2>

                                <p>{t("update.whatsNewInTheMostRecent")}</p>
                            </div>

                            <Link
                                to="/changelog"
                                className="update-changelog-header-link"
                            >
                                {t("update.seeAllChanges")}
                            </Link>
                        </div>

                        <div className="update-changelog-body">
                            {isLoading ? (
                                <div
                                    className="update-changelog-skeleton"
                                    role="status"
                                    aria-label={t("update.loadingLatestChange")}
                                >
                                    <Skeleton
                                        width={150}
                                        height={18}
                                    />
                                    <Skeleton
                                        width={90}
                                        height={12}
                                    />
                                    <Skeleton height={120} />
                                </div>
                            ) : latestChange ? (
                                <>
                                    <div className="update-changelog-version">
                                        <span className="update-changelog-version-number">
                                            v{latestChange.version?.replace(/^v/, "")}
                                        </span>

                                        <span className={`update-changelog-type update-changelog-type--${latestChange.type}`}>
                                            {latestChange.type === "major" && "Major"}
                                            {latestChange.type === "minor" && "Minor"}
                                            {latestChange.type === "patch" && "Patch"}
                                        </span>
                                    </div>

                                    <div className="update-changelog-date">
                                        <CalendarDays size={14} />

                                        <time>{latestChange.date.split("-").reverse().join("/")}</time>
                                    </div>

                                    <div className="update-changelog-description">
                                        <ChangelogDataComponent message={changelogText(latestChange)} />
                                    </div>
                                </>
                            ) : (
                                <div className="update-changelog-empty">
                                    <span>{t("update.noInformationAvailable")}</span>
                                </div>
                            )}
                        </div>
                    </>
                </section>
            </div>
        </main>
    );
}
