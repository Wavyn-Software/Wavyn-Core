// components/MultiChat/StreamInfoSection.tsx

import { ExternalLink, Save, X } from "lucide-react";
import { type CSSProperties, type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type SimpleIcon, siKick, siTwitch, siYoutube } from "simple-icons";

import { t } from "../../i18n";
import SimpleIconComponent from "../Icons/SimpleIconComponent";
import useDropdownPosition from "../../hooks/useDropdownPosition";
import { apiRequest } from "../../lib/api";
import { useToast } from "../../toast/ToastContext";

import { PLATFORM_LABELS, Platform } from "../../shared/Platform";
import type { StreamCategory } from "../../shared/StreamCategory";
import type { StreamInfoChanges, StreamInfoPlatform, StreamInfoState } from "../../shared/StreamInfo";
import StableLabel from "../ui/StableLabel";

const PLATFORMS: StreamInfoPlatform[] = [Platform.Twitch, Platform.Kick, Platform.YouTube];

/** Las que tienen categorías en su API (YouTube, solo el título). */
const WITH_CATEGORIES: StreamInfoPlatform[] = [Platform.Twitch, Platform.Kick];

const ICONS: Record<StreamInfoPlatform, SimpleIcon> = {
    [Platform.Twitch]: siTwitch,
    [Platform.Kick]: siKick,
    [Platform.YouTube]: siYoutube
};

const SEARCH_DELAY = 300;
const MAX_RESULTS = 8;

/** Una categoría encontrada, con su versión de cada plataforma (mismo nombre). */
interface FoundCategory {
    name: string;
    byPlatform: Partial<Record<StreamInfoPlatform, StreamCategory>>;
}

type Loaded = Partial<Record<StreamInfoPlatform, StreamInfoState>>;

const color = (platform: StreamInfoPlatform) => `#${ICONS[platform].hex}`;

/** Por qué no se puede cambiar desde aquí en esa plataforma, o null si se puede. */
function blockedReason(state: StreamInfoState | undefined): string | null {
    if (!state) return t("streamInfoSection.notConnected");
    if ("error" in state) return state.error;

    return state.info.blocked;
}

/** La portada de una categoría, con el borde del color de su plataforma. */
function Cover({ platform, category }: Readonly<{ platform: StreamInfoPlatform; category?: StreamCategory }>) {
    if (!category?.image) return null;

    return (
        <span
            className="stream-info__cover"
            style={{ "--platform-color": color(platform) } as CSSProperties}
            title={PLATFORM_LABELS[platform]}
        >
            <img
                src={category.image}
                alt=""
            />
        </span>
    );
}

/** Los interruptores de las plataformas a la izquierda del campo: en cuáles se cambia. */
function PlatformToggles({
    platforms,
    active,
    blocked,
    disabled,
    onToggle
}: Readonly<{
    platforms: StreamInfoPlatform[];
    active: StreamInfoPlatform[];
    blocked: (platform: StreamInfoPlatform) => string | null;
    disabled: boolean;
    onToggle: (platform: StreamInfoPlatform) => void;
}>) {
    return (
        <div className="stream-info__toggles">
            {platforms.map(platform => {
                const reason = blocked(platform);
                const on = active.includes(platform) && reason === null;

                return (
                    <button
                        key={platform}
                        type="button"
                        className={`stream-info__toggle${on ? " stream-info__toggle--active" : ""}`}
                        style={{ "--platform-color": color(platform) } as CSSProperties}
                        aria-pressed={on}
                        aria-label={PLATFORM_LABELS[platform]}
                        title={
                            reason ??
                            t(on ? "streamInfo.dontChangeOn" : "streamInfo.changeOn", { platform: PLATFORM_LABELS[platform] })
                        }
                        disabled={disabled || reason !== null}
                        onClick={() => onToggle(platform)}
                    >
                        <SimpleIconComponent
                            icon={ICONS[platform]}
                            color={on ? color(platform) : "currentColor"}
                            size={14}
                        />
                    </button>
                );
            })}
        </div>
    );
}

interface Props {
    /**
     * Lee la información del directo de las plataformas conectadas (las que no lo están, no se incluyen). Cada app la
     * pide a su servidor; si cambia, se vuelve a leer.
     */
    load: () => Promise<Loaded>;
    /** Cambia el título o la categoría en una plataforma; si no se puede, lanza el error. */
    save: (platform: StreamInfoPlatform, changes: StreamInfoChanges) => Promise<void>;
    /** Lo que se muestra si no hay ninguna plataforma conectada. */
    emptyText: string;
    /** Lo que se muestra si a la cuenta de una plataforma le faltan permisos: p. ej. un botón para volver a conectarla. */
    reconnect?: (platform: StreamInfoPlatform, reload: () => void) => ReactNode;
    /** Abre la página de la plataforma. */
    openLink: (url: string) => void;
}

/**
 * El título y la categoría del directo, como los comandos: un campo para el título y otro para la categoría (con
 * autocompletado), y a su izquierda las plataformas en las que se cambian. Donde no se puede cambiar desde aquí, se
 * dice por qué y se abre su página.
 */
export default function StreamInfoSection({ load: read, save: saveOn, emptyText, reconnect, openLink }: Readonly<Props>) {
    const toast = useToast();

    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const [title, setTitle] = useState("");
    const [titleTargets, setTitleTargets] = useState<StreamInfoPlatform[]>([]);

    const [categoryTargets, setCategoryTargets] = useState<StreamInfoPlatform[]>([]);
    const [query, setQuery] = useState("");
    const [found, setFound] = useState<FoundCategory[]>([]);
    const [chosen, setChosen] = useState<FoundCategory | null>(null);
    const [highlighted, setHighlighted] = useState(0);
    const [listOpen, setListOpen] = useState(false);

    // Las sugerencias, en el desplegable de Wavyn (en un portal, pegado al campo)
    const categoryFieldRef = useRef<HTMLDivElement>(null);
    const suggestionsRef = useRef<HTMLDivElement>(null);

    const load = useCallback(async () => {
        try {
            const result = await read();
            const editable = PLATFORMS.filter(platform => result[platform] && blockedReason(result[platform]) === null);
            const titleOf = (platform: StreamInfoPlatform) => {
                const state = result[platform];
                return state && "info" in state ? state.info.title : "";
            };

            setLoaded(result);
            setLoadError(null);
            setTitleTargets(editable);
            setCategoryTargets(editable.filter(platform => WITH_CATEGORIES.includes(platform)));
            setTitle(editable.map(titleOf).find(Boolean) ?? "");
        } catch (error) {
            setLoadError(error instanceof Error ? error.message : t("streamInfoSection.couldntReadTheStreamInformation"));
        }
    }, [read]);

    useEffect(() => {
        void load();
    }, [load]);

    const infoOf = (platform: StreamInfoPlatform) => {
        const state = loaded?.[platform];
        return state && "info" in state ? state.info : null;
    };
    const blocked = (platform: StreamInfoPlatform) =>
        loaded ? blockedReason(loaded[platform]) : t("blockedTermsSection.loading");

    const activeTitle = titleTargets.filter(platform => blocked(platform) === null);
    const activeCategory = categoryTargets.filter(platform => blocked(platform) === null);
    const searchKey = activeCategory.join(",");

    // Las categorías de las plataformas marcadas, juntas las del mismo nombre
    useEffect(() => {
        const text = query.trim();
        if (!text || chosen) {
            setFound([]);
            return;
        }

        let active = true;
        const timeout = window.setTimeout(() => {
            const searched = searchKey.split(",").filter(Boolean) as StreamInfoPlatform[];

            void Promise.all(
                searched.map(platform =>
                    apiRequest<StreamCategory[]>(
                        `/api/stream-info/categories?platform=${platform}&q=${encodeURIComponent(text)}`
                    ).then(
                        categories => [platform, categories] as const,
                        () => [platform, [] as StreamCategory[]] as const
                    )
                )
            ).then(results => {
                if (!active) return;

                const byName = new Map<string, FoundCategory>();
                for (const [platform, categories] of results) {
                    for (const category of categories) {
                        const key = category.name.toLowerCase();
                        const entry = byName.get(key) ?? { name: category.name, byPlatform: {} };
                        entry.byPlatform[platform] = category;
                        byName.set(key, entry);
                    }
                }

                setFound([...byName.values()].slice(0, MAX_RESULTS));
                setHighlighted(0);
            });
        }, SEARCH_DELAY);

        return () => {
            active = false;
            window.clearTimeout(timeout);
        };
    }, [query, chosen, searchKey]);

    const limit = Math.min(...activeTitle.map(platform => infoOf(platform)?.maxTitle ?? Infinity));
    const tooLong = Number.isFinite(limit) && title.trim().length > limit;
    const titleChanges = activeTitle.filter(platform => title.trim() !== "" && title.trim() !== infoOf(platform)?.title);
    const categoryChanges = chosen ? activeCategory.filter(platform => chosen.byPlatform[platform]) : [];
    const missing = chosen ? activeCategory.filter(platform => !chosen.byPlatform[platform]) : [];

    function toggle(setter: typeof setTitleTargets, platform: StreamInfoPlatform) {
        setter(current => (current.includes(platform) ? current.filter(item => item !== platform) : [...current, platform]));
    }

    const suggestionsOpen = listOpen && found.length > 0;
    const suggestionsStyle = useDropdownPosition(suggestionsOpen, categoryFieldRef, suggestionsRef);

    function choose(category: FoundCategory) {
        setChosen(category);
        setQuery(category.name);
        setListOpen(false);
    }

    function handleCategoryKeys(event: KeyboardEvent<HTMLInputElement>) {
        if (!listOpen || found.length === 0) return;

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setHighlighted(index => (index + step + found.length) % found.length);
        } else if (event.key === "Enter" || event.key === "Tab") {
            event.preventDefault();
            choose(found[Math.min(highlighted, found.length - 1)]);
        } else if (event.key === "Escape") {
            setListOpen(false);
        }
    }

    async function save() {
        setSaving(true);

        const changed = PLATFORMS.filter(platform => titleChanges.includes(platform) || categoryChanges.includes(platform));

        const results = await Promise.all(
            changed.map(async platform => {
                try {
                    await saveOn(platform, {
                        title: titleChanges.includes(platform) ? title.trim() : undefined,
                        categoryId: categoryChanges.includes(platform) ? chosen?.byPlatform[platform]?.id : undefined
                    });

                    return { platform, error: null };
                } catch (error) {
                    return {
                        platform,
                        error: error instanceof Error ? error.message : t("streamInfoSection.couldntUpdateTheStream")
                    };
                }
            })
        );

        const done = results.filter(({ error }) => error === null).map(({ platform }) => PLATFORM_LABELS[platform]);

        if (done.length > 0) toast.success({ title: t("streamInfoSection.streamUpdated"), message: done.join(", ") });

        for (const { platform, error } of results) {
            if (error !== null)
                toast.error({
                    title: t("streamInfoSection.couldntChangeItOn", { value: PLATFORM_LABELS[platform] }),
                    message: error
                });
        }

        setChosen(null);
        setQuery("");
        setSaving(false);
        await load();
    }

    if (loadError) return <p className="stream-info__notice">{loadError}</p>;
    if (!loaded) return <p className="stream-info__notice">{t("streamInfoSection.loadingTheStreamInformation")}</p>;

    const connected = PLATFORMS.filter(platform => loaded[platform]);
    // Solo se muestran los campos de las plataformas donde se puede cambiar
    const editable = connected.filter(platform => blocked(platform) === null);
    const categoryPlatforms = editable.filter(platform => WITH_CATEGORIES.includes(platform));
    const blockedPlatforms = connected.filter(platform => blocked(platform) !== null);

    if (connected.length === 0) return <p className="stream-info__notice">{emptyText}</p>;

    return (
        <div className="stream-info">
            {editable.length > 0 && (
                <div className="stream-info__row">
                    <span className="stream-info__row-label">{t("streamInfoSection.title")}</span>

                    <div className="stream-info__field">
                        <PlatformToggles
                            platforms={editable}
                            active={titleTargets}
                            blocked={blocked}
                            disabled={saving}
                            onToggle={platform => toggle(setTitleTargets, platform)}
                        />

                        <input
                            type="text"
                            value={title}
                            disabled={saving || activeTitle.length === 0}
                            placeholder={t("streamInfoSection.streamTitle")}
                            aria-label={t("streamInfoSection.streamTitle")}
                            onChange={event => setTitle(event.target.value)}
                        />

                        {Number.isFinite(limit) && (
                            <small className={tooLong ? "stream-info__count stream-info__count--over" : "stream-info__count"}>
                                {title.trim().length}/{limit}
                            </small>
                        )}
                    </div>
                </div>
            )}

            {categoryPlatforms.length > 0 && (
                <div className="stream-info__row">
                    <span className="stream-info__row-label">{t("streamInfoSection.category")}</span>

                    <div
                        ref={categoryFieldRef}
                        className="stream-info__field"
                    >
                        <PlatformToggles
                            platforms={categoryPlatforms}
                            active={categoryTargets}
                            blocked={blocked}
                            disabled={saving}
                            onToggle={platform => toggle(setCategoryTargets, platform)}
                        />

                        {chosen &&
                            WITH_CATEGORIES.map(platform => (
                                <Cover
                                    key={platform}
                                    platform={platform}
                                    category={chosen.byPlatform[platform]}
                                />
                            ))}

                        <input
                            type="text"
                            value={query}
                            disabled={saving || activeCategory.length === 0}
                            placeholder={t("streamInfoSection.searchForACategory")}
                            aria-label={t("streamInfoSection.streamCategory")}
                            role="combobox"
                            aria-expanded={suggestionsOpen}
                            onChange={event => {
                                setQuery(event.target.value);
                                setChosen(null);
                                setListOpen(true);
                            }}
                            onFocus={() => setListOpen(true)}
                            onBlur={() => setListOpen(false)}
                            onKeyDown={handleCategoryKeys}
                        />

                        {chosen && (
                            <button
                                type="button"
                                className="stream-info__undo"
                                title={t("streamInfoSection.keepTheCurrentCategory")}
                                aria-label={t("streamInfoSection.keepTheCurrentCategory")}
                                onClick={() => {
                                    setChosen(null);
                                    setQuery("");
                                }}
                            >
                                <X size={13} />
                            </button>
                        )}

                        {suggestionsOpen &&
                            suggestionsStyle &&
                            createPortal(
                                <div
                                    ref={suggestionsRef}
                                    className="form-select-dropdown"
                                    style={suggestionsStyle}
                                >
                                    <div
                                        className="form-select-options"
                                        role="listbox"
                                    >
                                        {found.map((category, index) => (
                                            <button
                                                key={category.name}
                                                type="button"
                                                role="option"
                                                aria-selected={index === highlighted}
                                                className={`form-select-option ${index === highlighted ? "form-select-option--selected" : ""}`}
                                                onMouseDown={event => event.preventDefault()}
                                                onMouseEnter={() => setHighlighted(index)}
                                                onClick={() => choose(category)}
                                            >
                                                <span className="form-select-option-header">
                                                    {WITH_CATEGORIES.map(platform => (
                                                        <Cover
                                                            key={platform}
                                                            platform={platform}
                                                            category={category.byPlatform[platform]}
                                                        />
                                                    ))}

                                                    <span className="form-select-option-label">{category.name}</span>
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>,
                                document.body
                            )}
                    </div>
                </div>
            )}

            {chosen && missing.length > 0 && (
                <p className="stream-info__notice">
                    {t("streamInfo.notOn", {
                        name: chosen.name,
                        platforms: missing.map(platform => PLATFORM_LABELS[platform]).join(t("streamInfo.nor"))
                    })}
                </p>
            )}

            <ul className="stream-info__now">
                {connected.map(platform => {
                    const now = infoOf(platform);
                    if (!now) return null;

                    return (
                        <li key={platform}>
                            <SimpleIconComponent
                                icon={ICONS[platform]}
                                color={color(platform)}
                                size={13}
                            />
                            <span>{now.title || t("streamInfoSection.untitled")}</span>
                            {now.category && <small>{now.category.name}</small>}
                        </li>
                    );
                })}
            </ul>

            {blockedPlatforms.map(platform => {
                const link = infoOf(platform)?.link;

                return (
                    <div
                        key={platform}
                        className="stream-info__blocked"
                    >
                        <p className="stream-info__notice">{blocked(platform)}</p>
                        {infoOf(platform)?.needsReconnect && reconnect?.(platform, () => void load())}
                        {link && (
                            <button
                                type="button"
                                className="panel-button"
                                onClick={() => openLink(link)}
                            >
                                {t("streamInfo.open", {
                                    platform: platform === Platform.YouTube ? "YouTube Studio" : PLATFORM_LABELS[platform]
                                })}
                                <ExternalLink size={13} />
                            </button>
                        )}
                    </div>
                );
            })}

            {editable.length > 0 && (
                <div className="stream-info__actions">
                    <button
                        type="button"
                        className="panel-button"
                        disabled={saving || tooLong || (titleChanges.length === 0 && categoryChanges.length === 0)}
                        onClick={() => void save()}
                    >
                        <StableLabel
                            icon={<Save size={14} />}
                            options={[t("streamInfoSection.saveChanges"), t("streamInfoSection.saving")]}
                            current={saving ? 1 : 0}
                        />
                    </button>
                </div>
            )}
        </div>
    );
}
