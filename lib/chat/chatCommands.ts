// lib/chat/chatCommands.ts

import { type MessageKey, t } from "../../i18n";
import type { ChatModes } from "../../shared/ChatModes";
import type { Platform } from "../../shared/Platform";
import { parseDuration } from "../time";

export type AnnouncementColor = "primary" | "blue" | "green" | "orange" | "purple";

/** Colores de los anuncios de Twitch, como se ven en su chat; el principal es el del canal. */
export const ANNOUNCEMENT_COLORS: readonly { color: AnnouncementColor; label: string; value: string }[] = [
    {
        color: "primary",
        get label() {
            return t("command.color.primary");
        },
        value: "#9146ff"
    },
    {
        color: "blue",
        get label() {
            return t("command.color.blue");
        },
        value: "#00b5d6"
    },
    {
        color: "green",
        get label() {
            return t("command.color.green");
        },
        value: "#00db84"
    },
    {
        color: "orange",
        get label() {
            return t("command.color.orange");
        },
        value: "#ffb31a"
    },
    {
        color: "purple",
        get label() {
            return t("command.color.purple");
        },
        value: "#c86bff"
    }
];

/** Un comando del campo del chat ya leído: se envía así a la parte Rust de cada app (`Command` o `ChatCommand`). */
export type ChatCommand =
    | { kind: "title"; text: string }
    | { kind: "category"; text: string }
    | { kind: "modes"; modes: Partial<ChatModes> }
    | { kind: "shield"; active: boolean }
    | { kind: "clear" }
    | { kind: "announcement"; color: AnnouncementColor; text: string }
    /** Sin `seconds`, fijado hasta que acabe el directo. */
    | { kind: "pin"; seconds?: number; text: string }
    | { kind: "ban"; user: string; reason?: string }
    | { kind: "timeout"; user: string; seconds: number; reason?: string }
    | { kind: "unban"; user: string }
    | { kind: "warn"; user: string; reason: string }
    | { kind: "shoutout"; channel: string }
    | { kind: "marker"; note?: string }
    /** Segundos de la pausa publicitaria. */
    | { kind: "commercial"; length: number }
    | { kind: "raid"; channel: string }
    | { kind: "unraid" }
    | { kind: "vip"; user: string; on: boolean }
    | { kind: "mod"; user: string; on: boolean }
    | { kind: "clip" }
    /** Lo lee en el directo el texto a voz de Wavyn - APP. */
    | { kind: "say"; text: string };

export interface ChatCommandInfo {
    /** Nombre sin la barra. */
    name: string;
    /** Lo que va detrás del nombre. */
    usage?: string;
    description: string;
    /** Otros nombres que también funcionan. */
    aliases?: string[];
}

/** Los comandos, para sugerirlos al escribir "/". */
export const CHAT_COMMANDS: readonly ChatCommandInfo[] = [
    {
        name: "title",
        get usage() {
            return t("command.args.title");
        },
        get description() {
            return t("command.description.title");
        },
        aliases: ["titulo"]
    },
    {
        name: "category",
        get usage() {
            return t("command.args.category");
        },
        get description() {
            return t("command.description.category");
        },
        aliases: ["game", "categoria"]
    },
    {
        name: "emotemode",
        usage: "on | off",
        get description() {
            return t("command.description.emotemode");
        },
        aliases: ["emoteonly"]
    },
    {
        name: "slow",
        get usage() {
            return t("command.args.slow");
        },
        get description() {
            return t("command.description.slow");
        }
    },
    {
        name: "followers",
        usage: "[10m, 1h, 1d...] | off",
        get description() {
            return t("command.description.followers");
        }
    },
    {
        name: "subscribers",
        usage: "on | off",
        get description() {
            return t("command.description.subscribers");
        },
        aliases: ["subs"]
    },
    {
        name: "uniquechat",
        usage: "on | off",
        get description() {
            return t("command.description.uniquechat");
        }
    },
    {
        name: "shield",
        usage: "on | off",
        get description() {
            return t("command.description.shield");
        }
    },
    {
        name: "clear",
        get description() {
            return t("command.description.clear");
        }
    },
    {
        name: "announcement",
        get usage() {
            return t("command.args.announcement");
        },
        get description() {
            return t("command.description.announcement");
        },
        aliases: ["announce", "anuncio"]
    },
    {
        name: "pin",
        get usage() {
            return t("command.args.pin");
        },
        get description() {
            return t("command.description.pin");
        },
        aliases: ["fijar"]
    },
    {
        name: "clip",
        get description() {
            return t("command.description.clip");
        }
    },
    {
        name: "say",
        get usage() {
            return t("command.args.message");
        },
        get description() {
            return t("command.description.say");
        },
        aliases: ["tts"]
    },
    {
        name: "marker",
        get usage() {
            return t("command.args.marker");
        },
        get description() {
            return t("command.description.marker");
        }
    },
    {
        name: "shoutout",
        get usage() {
            return t("command.args.channel");
        },
        get description() {
            return t("command.description.shoutout");
        },
        aliases: ["so"]
    },
    {
        name: "raid",
        get usage() {
            return t("command.args.channel");
        },
        get description() {
            return t("command.description.raid");
        }
    },
    {
        name: "unraid",
        get description() {
            return t("command.description.unraid");
        }
    },
    {
        name: "commercial",
        usage: "[30 | 60 | 90 | 120 | 150 | 180]",
        get description() {
            return t("command.description.commercial");
        },
        aliases: ["ad"]
    },
    {
        name: "warn",
        get usage() {
            return t("command.args.userAndReason");
        },
        get description() {
            return t("command.description.warn");
        }
    },
    {
        name: "vip",
        get usage() {
            return t("command.args.user");
        },
        get description() {
            return t("command.description.vip");
        }
    },
    {
        name: "unvip",
        get usage() {
            return t("command.args.user");
        },
        get description() {
            return t("command.description.unvip");
        }
    },
    {
        name: "mod",
        get usage() {
            return t("command.args.user");
        },
        get description() {
            return t("command.description.mod");
        }
    },
    {
        name: "unmod",
        get usage() {
            return t("command.args.user");
        },
        get description() {
            return t("command.description.unmod");
        }
    },
    {
        name: "timeout",
        get usage() {
            return t("command.args.timeout");
        },
        get description() {
            return t("command.description.timeout");
        }
    },
    {
        name: "ban",
        get usage() {
            return t("command.args.ban");
        },
        get description() {
            return t("command.description.ban");
        }
    },
    {
        name: "unban",
        get usage() {
            return t("command.args.user");
        },
        get description() {
            return t("command.description.unban");
        },
        aliases: ["untimeout"]
    }
];

const DEFAULT_SLOW = 30;
const DEFAULT_TIMEOUT = 600;

/** Duración con su unidad (30s, 5m): un número solo no lo es. */
const durationWithUnit = (word: string) => (/[a-z]$/i.test(word) ? parseDuration(word, 1) : null);

/** El color de un anuncio por su nombre (también en español). */
export function announcementColor(word: string): AnnouncementColor | null {
    switch (word.toLowerCase()) {
        case "primary":
        case "principal":
        case "default":
            return "primary";
        case "blue":
        case "azul":
            return "blue";
        case "green":
        case "verde":
            return "green";
        case "orange":
        case "naranja":
            return "orange";
        case "purple":
        case "morado":
        case "púrpura":
        case "purpura":
            return "purple";
        default:
            return null;
    }
}

/** El texto es un comando ("//texto" se envía como mensaje "/texto"). */
export function isCommand(text: string) {
    return text.startsWith("/") && !text.startsWith("//");
}

/** Comandos que empiezan por lo escrito, mientras aún no hay espacio tras el nombre. */
export function suggestCommands(text: string): ChatCommandInfo[] {
    if (!isCommand(text) || /\s/.test(text)) return [];

    const typed = text.slice(1).toLowerCase();

    return CHAT_COMMANDS.filter(
        command => command.name.startsWith(typed) || command.aliases?.some(alias => alias.startsWith(typed))
    );
}

class UsageError extends Error {}

/** on / off de los comandos como "/emotemode off" (sin nada, on). */
function readSwitch(argument: string): boolean {
    switch (argument.toLowerCase()) {
        case "":
        case "on":
        case "si":
        case "sí":
        case "1":
        case "true":
            return true;
        case "off":
        case "no":
        case "0":
        case "false":
            return false;
        default:
            throw new UsageError(t("command.notOnOff", { value: argument }));
    }
}

/** Separa la primera palabra del resto. */
function firstWord(text: string): [string, string] {
    const match = /^(\S+)\s*([\s\S]*)$/.exec(text.trim());

    return match ? [match[1], match[2].trim()] : ["", ""];
}

/** «Uso: /ban <usuario> [motivo]». */
const usageOf = (name: string, args: MessageKey) => t("command.usage", { usage: `/${name} ${t(args)}` });

function userAndRest(rest: string, name: string, args: MessageKey): [string, string | undefined] {
    const [user, more] = firstWord(rest);
    const target = user.replace(/^@/, "");

    if (!target) throw new UsageError(usageOf(name, args));

    return [target, more || undefined];
}

/** Lee un comando (el texto empieza por /). Los nombres de Twitch y formas on/off (/emotemode off). */
export function parseCommand(input: string): ChatCommand | { error: string } {
    try {
        return readCommand(input);
    } catch (error) {
        if (error instanceof UsageError) return { error: error.message };
        throw error;
    }
}

function readCommand(input: string): ChatCommand {
    const [rawName, rest] = firstWord(input.trim().replace(/^\/+/, ""));
    const name = rawName.toLowerCase();
    const argument = rest.toLowerCase();

    switch (name) {
        case "title":
        case "titulo":
        case "título":
            if (!rest) throw new UsageError(usageOf("title", "command.args.title"));
            return { kind: "title", text: rest };

        case "category":
        case "categoria":
        case "categoría":
        case "game":
        case "juego":
            if (!rest) throw new UsageError(usageOf("category", "command.args.category"));
            return { kind: "category", text: rest };

        case "slow":
        case "slowmode": {
            if (["off", "no", "0"].includes(argument)) return { kind: "modes", modes: { slow: null } };
            if (!argument || argument === "on") return { kind: "modes", modes: { slow: DEFAULT_SLOW } };

            const seconds = parseDuration(argument, 1);
            if (seconds === null) throw new UsageError(usageOf("slow", "command.args.slow"));
            return { kind: "modes", modes: { slow: seconds } };
        }
        case "slowoff":
            return { kind: "modes", modes: { slow: null } };

        case "followers":
        case "followersmode":
        case "followmode": {
            if (["off", "no"].includes(argument)) return { kind: "modes", modes: { followers: null } };
            if (!argument || argument === "on") return { kind: "modes", modes: { followers: 0 } };

            const seconds = parseDuration(argument, 60);
            if (seconds === null) throw new UsageError(t("command.usage", { usage: "/followers [10m, 1h, 1d...] | off" }));
            return { kind: "modes", modes: { followers: Math.floor(seconds / 60) } };
        }
        case "followersoff":
            return { kind: "modes", modes: { followers: null } };

        case "subscribers":
        case "subs":
        case "submode":
        case "subscribersmode":
        case "subsmode":
            return { kind: "modes", modes: { subscribers: readSwitch(argument) } };
        case "subscribersoff":
        case "subsoff":
            return { kind: "modes", modes: { subscribers: false } };

        case "emoteonly":
        case "emotemode":
        case "emotesonly":
        case "emotes":
            return { kind: "modes", modes: { emotes: readSwitch(argument) } };
        case "emoteonlyoff":
        case "emotesoff":
            return { kind: "modes", modes: { emotes: false } };

        case "uniquechat":
        case "uniquemode":
        case "unique":
        case "r9kbeta":
            return { kind: "modes", modes: { unique: readSwitch(argument) } };
        case "uniquechatoff":
        case "uniqueoff":
        case "r9kbetaoff":
            return { kind: "modes", modes: { unique: false } };

        case "shield":
        case "shieldmode":
            return { kind: "shield", active: readSwitch(argument) };
        case "shieldoff":
            return { kind: "shield", active: false };

        case "clear":
            return { kind: "clear" };

        case "announcement":
        case "announce":
        case "anuncio": {
            // El color es opcional: si la primera palabra no es uno, es parte del mensaje.
            const [first, more] = firstWord(rest);
            const color = announcementColor(first);
            const text = color ? more : rest;

            if (!text) throw new UsageError(usageOf("announcement", "command.args.announcement"));
            return { kind: "announcement", color: color ?? "primary", text };
        }

        case "pin":
        case "fijar": {
            const [first, more] = firstWord(rest);
            const seconds = durationWithUnit(first);
            const text = seconds === null ? rest : more;

            if (!text) throw new UsageError(usageOf("pin", "command.args.pin"));
            return { kind: "pin", seconds: seconds ?? undefined, text };
        }

        case "ban": {
            const [user, reason] = userAndRest(rest, "ban", "command.args.ban");
            return { kind: "ban", user, reason };
        }
        case "timeout":
        case "to": {
            const [user, more] = userAndRest(rest, "timeout", "command.args.timeout");
            // La duración es opcional: si la siguiente palabra no lo es, empieza el motivo.
            const [first, reason] = firstWord(more ?? "");
            const seconds = first ? parseDuration(first, 1) : null;

            return seconds === null
                ? { kind: "timeout", user, seconds: DEFAULT_TIMEOUT, reason: more }
                : { kind: "timeout", user, seconds, reason: reason || undefined };
        }
        case "warn": {
            const [user, reason] = userAndRest(rest, "warn", "command.args.userAndReason");
            if (!reason) throw new UsageError(usageOf("warn", "command.args.userAndReason"));
            return { kind: "warn", user, reason };
        }
        case "shoutout":
        case "so":
            return { kind: "shoutout", channel: userAndRest(rest, "shoutout", "command.args.channel")[0] };
        case "marker":
        case "marcador":
            return { kind: "marker", note: rest || undefined };
        case "commercial":
        case "ad":
        case "ads": {
            const length = rest ? parseDuration(rest, 1) : 30;
            if (length === null) throw new UsageError(usageOf("commercial", "command.args.commercial"));
            return { kind: "commercial", length };
        }
        case "raid":
            return { kind: "raid", channel: userAndRest(rest, "raid", "command.args.channel")[0] };
        case "unraid":
            return { kind: "unraid" };
        case "vip":
        case "unvip":
            return { kind: "vip", user: userAndRest(rest, name, "command.args.user")[0], on: name === "vip" };
        case "mod":
        case "unmod":
            return { kind: "mod", user: userAndRest(rest, name, "command.args.user")[0], on: name === "mod" };
        case "clip":
            return { kind: "clip" };
        case "say":
        case "tts":
            if (!rest) throw new UsageError(usageOf("say", "command.args.message"));
            return { kind: "say", text: rest };

        case "unban":
        case "untimeout": {
            const [user] = userAndRest(rest, "unban", "command.args.user");
            return { kind: "unban", user };
        }
    }

    // Como en Twitch: /announceblue, /announcegreen...
    const color = name.startsWith("announce") ? announcementColor(name.slice("announce".length)) : null;
    if (color) {
        if (!rest) throw new UsageError(usageOf(name, "command.args.message"));
        return { kind: "announcement", color, text: rest };
    }

    throw new UsageError(t("command.unknown", { name }));
}

/** Lo que ha pasado en una plataforma. */
export type CommandResult = {
    platform: Platform;
    success: boolean;
    message?: string;
    error?: string;
    /** Página donde hacerlo, si la plataforma no deja hacerlo desde aquí. */
    link?: string;
    /** La categoría que se ha puesto: la encontrada, que puede no llamarse como se escribió. */
    category?: string;
};

/**
 * Los que Twitch (y en Kick, el título y la categoría) solo dejan hacer desde otra aplicación al dueño del canal: en uno
 * que se modera, abren su página.
 */
export const OWNER_ONLY: ReadonlySet<string> = new Set([
    "title",
    "category",
    "marker",
    "commercial",
    "raid",
    "unraid",
    "vip",
    "unvip",
    "mod",
    "unmod"
]);
