// lib/chat/slashCommands.ts

import { type MessageKey, t } from "../../i18n";
import { CHAT_COMMANDS, type ChatCommandInfo as ChatCommand } from "./chatCommands";

/** Qué se escribe en un parámetro: texto libre, un usuario, una categoría, el color de un anuncio o una opción. */
export type ParamKind = "text" | "user" | "category" | "color" | "choice";

/** Un parámetro de un comando: un recuadro con su nombre dentro del campo, como los comandos de Discord. */
export interface CommandParam {
    name: string;
    kind: ParamKind;
    optional?: boolean;
    /** Se queda con el resto del texto (puede tener espacios): es el último. */
    rest?: boolean;
    /** Lo que se sugiere (en las opciones también se puede escribir otra cosa). */
    options?: readonly string[];
    /** Lo que significa cada opción, junto a ella en la lista (p. ej. los segundos en minutos u horas). */
    labels?: Readonly<Record<string, string>>;
}

/** Las duraciones del timeout, en segundos (las mismas que los botones de moderación). */
const TIMEOUT_SECONDS = ["1", "30", "60", "600", "1800", "3600", "14400", "43200", "86400", "604800", "1209600"];
const TIMEOUT_LABELS: Readonly<Record<string, string>> = {
    "1": "1 s",
    "30": "30 s",
    "60": "1 min",
    "600": "10 min",
    "1800": "30 min",
    "3600": "1 h",
    "14400": "4 h",
    "43200": "12 h",
    get "86400"() {
        return t("time.days", { count: 1 });
    },
    get "604800"() {
        return t("time.days", { count: 7 });
    },
    get "1209600"() {
        return t("time.days", { count: 14 });
    }
};

/** Un parámetro con la clave de su nombre, que se traduce al pedirlo. */
type Param = Omit<CommandParam, "name"> & { name: MessageKey };

const user = (name: MessageKey = "command.param.user"): Param => ({ name, kind: "user" });
const onOff: Param = { name: "command.param.state", kind: "choice", options: ["on", "off"] };

/** Los parámetros de cada comando, por su nombre (no por sus alias). */
const COMMAND_PARAMS: Record<string, readonly Param[]> = {
    title: [{ name: "command.param.title", kind: "text", rest: true }],
    category: [{ name: "command.param.category", kind: "category", rest: true }],
    emotemode: [onOff],
    subscribers: [onOff],
    uniquechat: [onOff],
    shield: [onOff],
    slow: [{ name: "command.param.seconds", kind: "choice", optional: true, options: ["10", "30", "60", "120", "off"] }],
    followers: [{ name: "command.param.time", kind: "choice", optional: true, options: ["10m", "1h", "1d", "1w", "off"] }],
    pin: [
        { name: "command.param.duration", kind: "choice", optional: true, options: ["30s", "1m", "5m", "10m", "30m"] },
        { name: "command.param.message", kind: "text", rest: true }
    ],
    announcement: [
        { name: "command.param.color", kind: "color", optional: true },
        { name: "command.param.message", kind: "text", rest: true }
    ],
    marker: [{ name: "command.param.note", kind: "text", optional: true, rest: true }],
    say: [{ name: "command.param.message", kind: "text", rest: true }],
    shoutout: [user("command.param.channel")],
    raid: [user("command.param.channel")],
    commercial: [
        { name: "command.param.seconds", kind: "choice", optional: true, options: ["30", "60", "90", "120", "150", "180"] }
    ],
    warn: [user(), { name: "command.param.reason", kind: "text", rest: true }],
    vip: [user()],
    unvip: [user()],
    mod: [user()],
    unmod: [user()],
    timeout: [
        user(),
        { name: "command.param.seconds", kind: "choice", optional: true, options: TIMEOUT_SECONDS, labels: TIMEOUT_LABELS },
        { name: "command.param.reason", kind: "text", optional: true, rest: true }
    ],
    ban: [user(), { name: "command.param.reason", kind: "text", optional: true, rest: true }],
    unban: [user()]
};

/** El comando con ese nombre o alias (sin la barra). */
export function findCommand(name: string): ChatCommand | undefined {
    const typed = name.toLowerCase();

    return CHAT_COMMANDS.find(command => command.name === typed || command.aliases?.includes(typed));
}

export function commandParams(command: ChatCommand): readonly CommandParam[] {
    return (COMMAND_PARAMS[command.name] ?? []).map(param => ({ ...param, name: t(param.name) }));
}

/** El comando escrito hasta el espacio tras su nombre ("/ban "): pasa a escribirse en bloques. */
export function typedCommand(text: string): ChatCommand | undefined {
    const match = /^\/(\S+)\s$/.exec(text);

    return match ? findCommand(match[1]) : undefined;
}

/** El primer parámetro obligatorio sin rellenar, o -1. */
export function missingParam(params: readonly CommandParam[], values: readonly string[]): number {
    return params.findIndex((param, index) => !param.optional && !values[index]?.trim());
}

/** El comando como texto (/ban pepe spam), con lo escrito en cada parámetro. */
export function buildCommand(command: ChatCommand, values: readonly string[]): string {
    const params = commandParams(command);
    const parts = params
        .map((param, index) => {
            const value = values[index]?.trim() ?? "";
            return param.kind === "user" ? value.replace(/^@/, "") : value;
        })
        .filter(Boolean);

    return [`/${command.name}`, ...parts].join(" ");
}
