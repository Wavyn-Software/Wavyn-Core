// components/MultiChat/ChatComposer.tsx

import { Coins, Megaphone, Pin, SendHorizontal } from "lucide-react";
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { siKick, siTwitch, type SimpleIcon } from "simple-icons";

import useSavedState from "../../hooks/useSavedState";
import { t } from "../../i18n";
import { isFlags, isOneOf } from "../../lib/savedState";
import SimpleIconComponent from "../Icons/SimpleIconComponent";
import { useToast } from "../../toast/ToastContext";

import { apiRequest } from "../../lib/api";
import {
    ANNOUNCEMENT_COLORS,
    type AnnouncementColor,
    type ChatCommand,
    type ChatCommandInfo,
    type CommandResult,
    isCommand,
    OWNER_ONLY,
    parseCommand
} from "../../lib/chat/chatCommands";
import {
    type ChatSuggestion,
    type Chatter,
    commandPlatforms,
    getSuggestions,
    paramSuggestions,
    rememberSent,
    sentBefore
} from "../../lib/chat/chatSuggestions";
import { buildCommand, commandParams, findCommand, missingParam, typedCommand } from "../../lib/chat/slashCommands";

import { type ChatEmote, type ChatEmoteGroup, insertEmote } from "../../lib/chat/emotes";
import { toKickMessage } from "../../lib/chat/kickEmotes";
import { SEND_MAX_LENGTH, SEND_PLATFORMS, type SendPlatform, type SendResult } from "../../lib/chat/send";

import type { StreamCategory } from "../../shared/StreamCategory";
import { Platform } from "../../shared/Platform";
import EmotePicker from "./EmotePicker";

const PLATFORM_INFO: Record<SendPlatform, { label: string; icon: SimpleIcon; color: string }> = {
    [Platform.Twitch]: { label: "Twitch", icon: siTwitch, color: `#${siTwitch.hex}` },
    [Platform.Kick]: { label: "Kick", icon: siKick, color: `#${siKick.hex}` }
};

/** A qué chats se escribe, hasta que se elija otra cosa. */
const ALL_SELECTED: Record<SendPlatform, boolean> = { [Platform.Twitch]: true, [Platform.Kick]: true };
const isSelection = isFlags(SEND_PLATFORMS);
const isAnnouncementColor = isOneOf(ANNOUNCEMENT_COLORS.map(({ color }) => color));

/** Espera tras dejar de escribir antes de buscar las categorías. */
const CATEGORY_SEARCH_DELAY = 300;

export interface ChatComposerProps {
    /** Si la cuenta de cada plataforma está conectada y puede escribir. */
    isAvailable: (platform: SendPlatform) => boolean;
    /** Abre el modal para fijar un mensaje nuevo con lo escrito (solo con Twitch conectado). */
    onPin?: (text: string) => void;
    /** Quienes han escrito en cada chat, el más reciente primero: se sugieren al escribir @ y en los comandos. */
    chatters?: readonly Chatter[];
    /**
     * Lo que ha hecho un comando en cada plataforma: el Multi Chat lo muestra como respuesta al comando (solo aquí, no
     * en el chat del directo). Sin él, se avisa con toasts.
     */
    onCommandResult?: (command: string, results: CommandResult[]) => void;
    /** Envía un mensaje a los chats indicados (cada app, con su cuenta o su canal). */
    sendMessage: (platforms: SendPlatform[], text: string) => Promise<SendResult[]>;
    /** Ejecuta un comando ya leído en los chats indicados. `text`, como se escribió. */
    runCommand: (platforms: SendPlatform[], command: ChatCommand, text: string) => Promise<CommandResult[]>;
    /**
     * Si alguno de los chats indicados es del dueño del canal. Si no, lo que solo él puede hacer (OWNER_ONLY) se marca
     * y no se elige. Sin ella, siempre lo es.
     */
    isOwnTarget?: (platforms: SendPlatform[]) => boolean;
    /** Los comandos (por su nombre) que no se pueden usar ahora en los chats indicados, y por qué: se ven, sin elegirse. */
    disabledCommands?: (platforms: SendPlatform[]) => Readonly<Record<string, string | undefined>>;
    /**
     * Abre donde se ven y se canjean los puntos del canal: la API de Twitch no da los de un espectador ni deja canjearlos.
     * Sin ella, no hay botón.
     */
    onPoints?: () => void;
    /** Abre una página (la de un clip creado). */
    openLink: (url: string) => void;
    /** Abre la página de la plataforma donde hacer lo que no deja hacer desde aquí. Sin ella, `openLink`. */
    openPage?: (url: string) => void;
    /**
     * Abre esa página en cuanto falla el comando, sin esperar al clic (un navegador solo deja abrir ventanas al hacer
     * clic: ahí, se abre desde el aviso).
     */
    openPageAtOnce?: boolean;
    /** Los emotes que se pueden escribir en los chats indicados. Sin ella, no hay selector. */
    loadEmotes?: (platforms: SendPlatform[]) => Promise<ChatEmoteGroup[]>;
    /** Los chats elegidos se guardan aparte para cada valor: lo elegido con unos chats no vale para otros. */
    stateId?: string;
}

/** Un comando escrito en bloques, como en Discord: su nombre y un recuadro por parámetro. */
interface SlashState {
    command: ChatCommandInfo;
    values: string[];
}

/** Quita los saltos de línea: el mensaje se envía en una sola línea. */
function singleLine(value: string) {
    return value.replace(/[\r\n]+/g, " ");
}

/** El color de una plataforma, para el borde de las fotos y portadas. */
function platformColor(platform: Platform) {
    return PLATFORM_INFO[platform as SendPlatform]?.color;
}

/**
 * Campo fijo bajo el chat para enviar un mensaje a los chats seleccionados.
 * Enter envía; no se permiten saltos de línea. Lo que empieza por / es un comando (/title, /slow...): al elegirlo, se
 * escribe en bloques, con un recuadro para cada parámetro.
 */
export default function ChatComposer({
    isAvailable,
    onPin,
    chatters = [],
    onCommandResult,
    sendMessage,
    runCommand: runOnPlatforms,
    isOwnTarget = () => true,
    disabledCommands = () => ({}),
    onPoints,
    openLink,
    openPage = openLink,
    openPageAtOnce = false,
    loadEmotes,
    stateId
}: Readonly<ChatComposerProps>) {
    const toast = useToast();

    const [text, setText] = useState("");
    const [sending, setSending] = useState(false);
    const [selected, setSelected] = useSavedState(`wavyn.chat.send${stateId ? `:${stateId}` : ""}`, ALL_SELECTED, isSelection);

    const [highlighted, setHighlighted] = useState(0);
    const [suggestionsClosed, setSuggestionsClosed] = useState(false);
    // Modo anuncio (botón del megáfono): el texto se envía como /announcement con el color elegido
    const [announcing, setAnnouncing] = useState(false);
    const [announcementColor, setAnnouncementColor] = useSavedState<AnnouncementColor>(
        "wavyn.chat.announcementColor",
        "primary",
        isAnnouncementColor
    );
    // Posiciones atrás en lo enviado al recorrerlo con ↑ y ↓; 0, escribiendo.
    const [historyBack, setHistoryBack] = useState(0);

    // El comando que se escribe en bloques y el parámetro en el que se está
    const [slash, setSlash] = useState<SlashState | null>(null);
    const [activeParam, setActiveParam] = useState(0);
    // El usuario elegido de la lista: un comando sobre él va solo a su plataforma
    const [pickedUser, setPickedUser] = useState<Chatter | null>(null);
    // Las categorías encontradas en cada chat seleccionado
    const [categories, setCategories] = useState<Partial<Record<Platform, StreamCategory[]>>>({});

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const paramRefs = useRef<(HTMLInputElement | null)[]>([]);
    // Los emotes de Kick elegidos (nombre → id): en su chat se escriben con un código
    const kickEmotes = useRef(new Map<string, string>());

    const targets = SEND_PLATFORMS.filter(platform => selected[platform] && isAvailable(platform));

    const params = slash ? commandParams(slash.command) : [];
    const param = slash ? params[activeParam] : undefined;
    const paramValue = slash?.values[activeParam] ?? "";

    // Las categorías, mientras se escribe en el parámetro de la categoría
    const categoryQuery = param?.kind === "category" && !suggestionsClosed ? paramValue.trim() : "";
    const categoryTargets = targets.join(",");

    useEffect(() => {
        if (!categoryQuery) {
            setCategories({});
            return;
        }

        let cancelled = false;
        const timer = window.setTimeout(() => {
            const platforms = categoryTargets.split(",").filter(Boolean) as Platform[];

            void Promise.all(
                platforms.map(platform =>
                    apiRequest<StreamCategory[]>(
                        `/api/stream-info/categories?platform=${platform}&q=${encodeURIComponent(categoryQuery)}`
                    ).then(
                        found => [platform, found] as const,
                        () => [platform, []] as const
                    )
                )
            ).then(found => {
                if (!cancelled) setCategories(Object.fromEntries(found));
            });
        }, CATEGORY_SEARCH_DELAY);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [categoryQuery, categoryTargets]);

    // Lo que solo puede hacer el dueño del canal se marca si no es el de ningún chat seleccionado
    const ownTarget = isOwnTarget(targets);
    const disabled = new Map(Object.entries(disabledCommands(targets)));
    const suggestions: ChatSuggestion[] = (
        suggestionsClosed || announcing
            ? []
            : param
              ? paramSuggestions(param, paramValue, chatters, categories)
              : slash
                ? []
                : getSuggestions(text, chatters)
    ).map(suggestion => {
        if (!suggestion.key.startsWith("/")) return suggestion;

        const name = suggestion.key.slice(1);
        const reason =
            disabled.get(name) ??
            (!ownTarget && OWNER_ONLY.has(name) ? t("chatComposer.channelOwnerOnlyOpensItsPage") : undefined);

        return reason ? { ...suggestion, locked: true, description: reason } : suggestion;
    });

    const slashReady = slash !== null && missingParam(params, slash.values) === -1;
    const canSend = !sending && targets.length > 0 && (slash ? slashReady : text.trim().length > 0);

    // Al terminar de enviar, se devuelve el foco al campo.
    useEffect(() => {
        if (sending) return;

        if (slash) paramRefs.current[activeParam]?.focus({ preventScroll: true });
        else textareaRef.current?.focus({ preventScroll: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al terminar de enviar
    }, [sending]);

    /** Escribe un emote donde está el cursor. */
    function addEmote({ id, name }: ChatEmote, { source, platform }: ChatEmoteGroup) {
        const textarea = textareaRef.current;
        const result = insertEmote(text, name, textarea?.selectionStart ?? text.length, textarea?.selectionEnd ?? text.length);
        const emotes = new Map(kickEmotes.current);
        if (source === "platform" && platform === Platform.Kick) emotes.set(name, id);

        // En Kick cuenta el código, más largo que el nombre
        const message = result.text.trimEnd();
        const longest = targets.includes(Platform.Kick) ? toKickMessage(message, emotes) : message;
        if (longest.length > SEND_MAX_LENGTH) return;

        kickEmotes.current = emotes;

        setText(result.text.slice(0, SEND_MAX_LENGTH));
        setSuggestionsClosed(true);
        // Sin quitar el foco del buscador: así se eligen varios seguidos
        requestAnimationFrame(() => textarea?.setSelectionRange(result.cursor, result.cursor));
    }

    /** Pasa a escribir el comando en bloques, en su primer parámetro. */
    function startSlash(command: ChatCommandInfo) {
        setSlash({ command, values: commandParams(command).map(() => "") });
        setText("");
        setHighlighted(0);
        setSuggestionsClosed(false);
        focusParam(0);
    }

    /** Quita el comando entero y vuelve al campo de texto, vacío y con el cursor en él. */
    function exitSlash() {
        setText("");
        setSlash(null);
        setActiveParam(0);
        setPickedUser(null);
        setSuggestionsClosed(false);
        requestAnimationFrame(() => {
            const textarea = textareaRef.current;
            textarea?.focus();
            textarea?.setSelectionRange(textarea.value.length, textarea.value.length);
        });
    }

    function focusParam(index: number) {
        setActiveParam(index);
        setHighlighted(0);
        requestAnimationFrame(() => {
            const input = paramRefs.current[index];
            input?.focus();
            input?.setSelectionRange(input.value.length, input.value.length);
        });
    }

    function setParam(index: number, value: string) {
        setSlash(current =>
            current ? { ...current, values: current.values.map((v, i) => (i === index ? value : v)) } : current
        );
    }

    /** Envía el mensaje a los chats elegidos: a Kick, aparte si lleva emotes suyos, que en los demás se verían como código. */
    async function sendToTargets(message: string): Promise<SendResult[]> {
        const kickMessage = toKickMessage(message, kickEmotes.current);
        const others = targets.filter(platform => platform !== Platform.Kick);

        if (kickMessage === message || others.length === targets.length) return sendMessage(targets, message);
        if (others.length === 0) return sendMessage(targets, kickMessage);

        // Si uno falla del todo, el otro puede haberse enviado
        const attempt = (platforms: SendPlatform[], content: string) =>
            sendMessage(platforms, content).catch((error: unknown): SendResult[] =>
                platforms.map(platform => ({
                    platform,
                    success: false,
                    error: error instanceof Error ? error.message : undefined
                }))
            );

        return (await Promise.all([attempt(others, message), attempt([Platform.Kick], kickMessage)])).flat();
    }

    async function send() {
        if (!canSend) return;

        if (slash) {
            const missing = missingParam(params, slash.values);
            if (missing !== -1) {
                focusParam(missing);
                return;
            }

            setSending(true);
            await runCommand(buildCommand(slash.command, slash.values));
            return;
        }

        const message = text.trim();

        setSending(true);

        if (announcing) {
            await runCommand(`/announcement ${announcementColor} ${message}`);
            return;
        }

        if (isCommand(message)) {
            await runCommand(message);
            return;
        }

        try {
            // "//texto" envía "/texto" como mensaje
            const results = await sendToTargets(message.replace(/^\/\//, "/"));
            const failed = results.filter(result => !result.success);

            if (failed.length < results.length) {
                rememberSent(message);
                setText("");
                setHistoryBack(0);
            }

            for (const result of failed) {
                const label = PLATFORM_INFO[result.platform as SendPlatform]?.label ?? result.platform;

                toast.error({
                    title: t("chatComposer.couldntSendTo", { label }),
                    message: result.error ?? t("chatComposer.errorSendingTheMessage")
                });
            }
        } catch (error) {
            console.error("[MultiChatPanel] Error enviando el mensaje:", error);

            toast.error({
                title: t("chatComposer.couldntSendTheMessage"),
                message: error instanceof Error ? error.message : t("chatComposer.errorSendingTheMessage")
            });
        } finally {
            setSending(false);
        }
    }

    async function runCommand(command: string) {
        try {
            // Un comando sobre un usuario va solo a la plataforma donde está
            const parsed = parseCommand(command.trim());
            if ("error" in parsed) throw new Error(parsed.error);

            const reason = disabled.get(parsed.kind);
            if (reason) throw new Error(reason);

            const results = await runOnPlatforms(
                commandPlatforms(command, targets, chatters, pickedUser),
                parsed,
                command.trim()
            );

            if (results.some(result => result.success)) {
                if (!announcing) rememberSent(command);
                setText("");
                setHistoryBack(0);
                setSlash(null);
                setActiveParam(0);
                setPickedUser(null);
            }

            if (onCommandResult) {
                onCommandResult(command, results);

                // Lo que la plataforma no deja hacer desde aquí se abre en su página
                if (openPageAtOnce) {
                    for (const result of results) {
                        if (!result.success && result.link) openPage(result.link);
                    }
                }
                return;
            }

            for (const result of results) {
                const label = PLATFORM_INFO[result.platform as SendPlatform]?.label ?? result.platform;
                const link = result.link;

                if (result.success && link) {
                    // Lo creado tiene su página (un clip)
                    toast.success({
                        title: label,
                        message: result.message ?? t("commandReply.done"),
                        actionLabel: t("chatComposer.open"),
                        duration: 10_000,
                        onClick: () => openLink(link)
                    });
                } else if (result.success) {
                    toast.success({ title: label, message: result.message ?? t("commandReply.done") });
                } else if (link) {
                    // Lo que la plataforma no deja hacer desde aquí se hace en su página
                    if (openPageAtOnce) openPage(link);
                    toast.info({
                        title: label,
                        message: result.error ?? t("chatComposer.doItFromItsPage"),
                        actionLabel: t("chatComposer.open"),
                        duration: 10_000,
                        onClick: () => openPage(link)
                    });
                } else {
                    toast.error({
                        title: t("chatComposer.failed", { label }),
                        message: result.error ?? t("chatComposer.errorRunningTheCommand")
                    });
                }
            }
        } catch (error) {
            toast.error({
                title: t("chatComposer.invalidCommand"),
                message: error instanceof Error ? error.message : t("chatComposer.couldntRunTheCommand")
            });
        } finally {
            setSending(false);
        }
    }

    function complete(suggestion: ChatSuggestion) {
        // Lo que no se puede usar no se elige
        if (suggestion.locked) return;

        // Un comando de la lista: se escribe en bloques
        const command = !slash && suggestion.key.startsWith("/") ? findCommand(suggestion.key.slice(1)) : undefined;
        if (command) {
            startSlash(command);
            return;
        }

        if (slash) {
            setParam(activeParam, suggestion.apply);
            if (suggestion.user) setPickedUser(suggestion.user);

            // Al siguiente parámetro; en el último, no se sugiere más hasta seguir escribiendo
            if (activeParam < params.length - 1) focusParam(activeParam + 1);
            else setSuggestionsClosed(true);
            return;
        }

        setText(suggestion.apply);
        if (suggestion.user) setPickedUser(suggestion.user);
        setSuggestionsClosed(true);
        textareaRef.current?.focus();
    }

    /** Las flechas, Tab, Enter y Escape en la lista de sugerencias. true si la tecla era suya. */
    function handleSuggestionKeys(event: KeyboardEvent, value: string) {
        if (suggestions.length === 0) return false;

        const current = suggestions[Math.min(highlighted, suggestions.length - 1)];

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setHighlighted(index => (index + step + suggestions.length) % suggestions.length);
            return true;
        }

        if (current.locked && (event.key === "Tab" || event.key === "Enter")) {
            event.preventDefault();
            return true;
        }

        if (event.key === "Tab" || (event.key === "Enter" && current.apply.trim() !== value.trim())) {
            event.preventDefault();
            complete(current);
            return true;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            setSuggestionsClosed(true);
            return true;
        }

        return false;
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (handleSuggestionKeys(event, text)) return;

        // ↑ y ↓ recorren lo enviado, con el campo vacío o mientras se recorre.
        if ((event.key === "ArrowUp" || event.key === "ArrowDown") && (text === "" || historyBack > 0)) {
            const back = historyBack + (event.key === "ArrowUp" ? 1 : -1);
            const previous = back > 0 ? sentBefore(back) : "";

            if (previous !== undefined) {
                event.preventDefault();
                setHistoryBack(back);
                setText(previous);
                setSuggestionsClosed(true);
            }
            return;
        }

        // Enter (con o sin Shift) nunca inserta un salto de línea.
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void send();
        }
    }

    function handleParamKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
        const value = slash?.values[index] ?? "";
        const input = event.currentTarget;

        if (handleSuggestionKeys(event, value)) return;

        // Tab y Shift+Tab, de un parámetro a otro
        if (event.key === "Tab") {
            const next = index + (event.shiftKey ? -1 : 1);
            if (next >= 0 && next < params.length) {
                event.preventDefault();
                focusParam(next);
            }
            return;
        }

        // Un espacio al final de un parámetro de una palabra pasa al siguiente
        if (event.key === " " && !params[index]?.rest && value.trim() && input.selectionStart === value.length) {
            event.preventDefault();
            if (index < params.length - 1) focusParam(index + 1);
            return;
        }

        // Borrar con el parámetro vacío vuelve al anterior; en el primero, quita el comando
        if (event.key === "Backspace" && input.selectionStart === 0 && input.selectionEnd === 0) {
            event.preventDefault();
            if (index > 0) focusParam(index - 1);
            else exitSlash();
            return;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            exitSlash();
            return;
        }

        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void send();
        }
    }

    const placeholder =
        targets.length > 0
            ? announcing
                ? t("chatComposer.announcementOn", {
                      platforms: targets.map(platform => PLATFORM_INFO[platform].label).join(t("chatComposer.and"))
                  })
                : t("chatComposer.sendAMessageTo", {
                      platforms: targets.map(platform => PLATFORM_INFO[platform].label).join(t("chatComposer.and"))
                  })
            : SEND_PLATFORMS.some(isAvailable)
              ? t("chatComposer.selectAtLeastOneChat")
              : t("chatComposer.connectTheTwitchOrKickAccount");

    return (
        <form
            className="multi-chat-panel__composer"
            onSubmit={event => {
                event.preventDefault();
                void send();
            }}
        >
            {suggestions.length > 0 && (
                <ul
                    className="multi-chat-panel__commands"
                    role="listbox"
                    aria-label={t("chatComposer.suggestions")}
                >
                    {suggestions.map((suggestion, index) => (
                        <li
                            key={suggestion.key}
                            role="option"
                            aria-selected={index === highlighted}
                        >
                            <button
                                type="button"
                                className={`multi-chat-panel__command${index === highlighted ? " multi-chat-panel__command--active" : ""}${suggestion.locked ? " multi-chat-panel__command--locked" : ""}`}
                                onMouseDown={event => event.preventDefault()}
                                onMouseEnter={() => setHighlighted(index)}
                                aria-disabled={suggestion.locked}
                                onClick={() => complete(suggestion)}
                            >
                                <span className="multi-chat-panel__command-name">
                                    {suggestion.swatch && (
                                        <span
                                            className="multi-chat-panel__command-swatch"
                                            style={{ "--announcement-color": suggestion.swatch } as CSSProperties}
                                        />
                                    )}
                                    {suggestion.user && (
                                        <span
                                            className="multi-chat-panel__command-avatar"
                                            style={
                                                { "--platform-color": platformColor(suggestion.user.platform) } as CSSProperties
                                            }
                                            title={PLATFORM_INFO[suggestion.user.platform as SendPlatform]?.label}
                                        >
                                            {suggestion.user.avatar ? (
                                                <img
                                                    src={suggestion.user.avatar}
                                                    alt=""
                                                />
                                            ) : (
                                                suggestion.user.name.charAt(0).toUpperCase()
                                            )}
                                        </span>
                                    )}
                                    {suggestion.images?.map(image => (
                                        <span
                                            key={image.platform}
                                            className="multi-chat-panel__command-image"
                                            style={{ "--platform-color": platformColor(image.platform) } as CSSProperties}
                                            title={PLATFORM_INFO[image.platform as SendPlatform]?.label}
                                        >
                                            <img
                                                src={image.url}
                                                alt=""
                                            />
                                        </span>
                                    ))}
                                    {suggestion.label}
                                    {suggestion.params?.map(commandParam => (
                                        <span
                                            key={commandParam.name}
                                            className={`multi-chat-panel__command-param${commandParam.optional ? " multi-chat-panel__command-param--optional" : ""}`}
                                            title={commandParam.optional ? t("chatComposer.optional") : undefined}
                                        >
                                            {commandParam.name}
                                        </span>
                                    ))}
                                </span>
                                {suggestion.description && (
                                    <span className="multi-chat-panel__command-description">{suggestion.description}</span>
                                )}
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className="multi-chat-panel__composer-row">
                <div className="multi-chat-panel__composer-platforms">
                    {SEND_PLATFORMS.map(platform => {
                        const info = PLATFORM_INFO[platform];
                        const available = isAvailable(platform);
                        const active = available && selected[platform];

                        return (
                            <button
                                key={platform}
                                type="button"
                                className={`multi-chat-panel__composer-toggle${active ? " multi-chat-panel__composer-toggle--active" : ""}`}
                                style={{ "--platform-color": info.color } as CSSProperties}
                                aria-pressed={active}
                                aria-label={t("chatComposer.sendTo", { label: info.label })}
                                title={
                                    available
                                        ? t(active ? "chatComposer.disableSending" : "chatComposer.enableSending", {
                                              platform: info.label
                                          })
                                        : t("chatComposer.connectTheAccountToWriteIn", { label: info.label })
                                }
                                disabled={!available || sending}
                                onClick={() => setSelected(current => ({ ...current, [platform]: !current[platform] }))}
                            >
                                <SimpleIconComponent
                                    icon={info.icon}
                                    color={active ? info.color : "currentColor"}
                                    size={14}
                                />
                            </button>
                        );
                    })}
                </div>

                {announcing && (
                    <div
                        className="multi-chat-panel__announcement-colors"
                        role="radiogroup"
                        aria-label={t("chatComposer.announcementColor")}
                    >
                        <Megaphone size={13} />
                        <span>{t("chatComposer.announcement")}</span>
                        {ANNOUNCEMENT_COLORS.map(({ color, label, value }) => (
                            <button
                                key={color}
                                type="button"
                                role="radio"
                                aria-checked={announcementColor === color}
                                aria-label={label}
                                title={label}
                                className={`multi-chat-panel__announcement-color${announcementColor === color ? " multi-chat-panel__announcement-color--active" : ""}`}
                                style={{ "--announcement-color": value } as CSSProperties}
                                onClick={() => {
                                    setAnnouncementColor(color);
                                    textareaRef.current?.focus();
                                }}
                            />
                        ))}
                        <small>{t("chatComposer.onKickItsSentAsA")}</small>
                    </div>
                )}

                <button
                    type="button"
                    className={`multi-chat-panel__composer-toggle multi-chat-panel__composer-announce${announcing ? " multi-chat-panel__composer-toggle--active" : ""}`}
                    style={
                        {
                            "--platform-color": ANNOUNCEMENT_COLORS.find(c => c.color === announcementColor)?.value
                        } as CSSProperties
                    }
                    aria-pressed={announcing}
                    aria-label={t("chatComposer.announcementMode")}
                    title={announcing ? t("chatComposer.sendAsANormalMessage") : t("chatComposer.sendAsAnAnnouncement")}
                    disabled={sending}
                    onClick={() => {
                        if (slash) exitSlash();
                        setAnnouncing(current => !current);
                        textareaRef.current?.focus();
                    }}
                >
                    <Megaphone size={14} />
                </button>

                {onPin && (
                    <button
                        type="button"
                        className="multi-chat-panel__composer-toggle multi-chat-panel__composer-pin"
                        aria-label={t("chatComposer.pinMessage")}
                        title={t("chatComposer.sendANewMessageToThe")}
                        disabled={sending}
                        onClick={() => {
                            onPin(isCommand(text) || slash ? "" : text.trim());
                            setText("");
                            if (slash) exitSlash();
                        }}
                    >
                        <Pin size={14} />
                    </button>
                )}

                {loadEmotes && (
                    <EmotePicker
                        load={() => loadEmotes(targets)}
                        chats={targets}
                        disabled={sending || slash !== null || targets.length === 0}
                        onPick={addEmote}
                    />
                )}

                {onPoints && (
                    <button
                        type="button"
                        className="multi-chat-panel__composer-toggle multi-chat-panel__composer-points"
                        aria-label={t("chatComposer.points")}
                        title={t("chatComposer.pointsHint")}
                        onClick={onPoints}
                    >
                        <Coins size={14} />
                        <span>{t("chatComposer.points")}</span>
                    </button>
                )}

                {slash ? (
                    <div
                        className="panel-input multi-chat-panel__composer-input multi-chat-panel__slash"
                        onClick={event => {
                            if (event.target === event.currentTarget) paramRefs.current[activeParam]?.focus();
                        }}
                    >
                        <span
                            className="multi-chat-panel__slash-name"
                            title={slash.command.description}
                        >
                            /{slash.command.name}
                        </span>

                        {params.map((commandParam, index) => (
                            <label
                                key={commandParam.name}
                                className={`multi-chat-panel__slash-param${commandParam.rest ? " multi-chat-panel__slash-param--rest" : ""}${index === activeParam ? " multi-chat-panel__slash-param--active" : ""}`}
                            >
                                <span className="multi-chat-panel__slash-label">{commandParam.name}</span>
                                <input
                                    ref={element => {
                                        paramRefs.current[index] = element;
                                    }}
                                    value={slash.values[index] ?? ""}
                                    size={commandParam.rest ? undefined : Math.max((slash.values[index] ?? "").length, 3)}
                                    placeholder={commandParam.optional ? t("chatComposer.optionalValue") : undefined}
                                    maxLength={SEND_MAX_LENGTH}
                                    disabled={sending}
                                    aria-label={commandParam.name}
                                    onFocus={() => {
                                        if (activeParam !== index) {
                                            setActiveParam(index);
                                            setHighlighted(0);
                                        }
                                    }}
                                    onChange={event => {
                                        setParam(index, singleLine(event.target.value));
                                        setHighlighted(0);
                                        setSuggestionsClosed(false);
                                    }}
                                    onKeyDown={event => handleParamKeyDown(event, index)}
                                />
                            </label>
                        ))}

                        {params.length === 0 && <span className="multi-chat-panel__slash-hint">{slash.command.description}</span>}
                    </div>
                ) : (
                    <textarea
                        ref={textareaRef}
                        className="panel-input multi-chat-panel__composer-input"
                        rows={1}
                        wrap="off"
                        value={text}
                        maxLength={SEND_MAX_LENGTH}
                        placeholder={placeholder}
                        disabled={sending}
                        onChange={event => {
                            const value = singleLine(event.target.value);

                            // "/ban " (el comando y un espacio): se pasa a escribir en bloques
                            // (lo que no se puede usar, no: se queda como texto)
                            const typed = announcing ? undefined : typedCommand(value);
                            const command =
                                typed && !disabled.has(typed.name) && (ownTarget || !OWNER_ONLY.has(typed.name))
                                    ? typed
                                    : undefined;
                            if (command) {
                                startSlash(command);
                                return;
                            }

                            setText(value);
                            setHighlighted(0);
                            setSuggestionsClosed(false);
                            setHistoryBack(0);
                        }}
                        onKeyDown={handleKeyDown}
                    />
                )}

                <button
                    type="submit"
                    className="multi-chat-panel__composer-send"
                    aria-label={announcing ? t("chatComposer.sendAnnouncement") : t("chatComposer.sendMessage")}
                    title={announcing ? t("chatComposer.sendAnnouncementEnter") : t("chatComposer.sendMessageEnter")}
                    disabled={!canSend}
                >
                    <SendHorizontal size={14} />
                </button>
            </div>
        </form>
    );
}
