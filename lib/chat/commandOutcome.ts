// lib/chat/commandOutcome.ts

import { t } from "../../i18n";
import type { ChatModes } from "../../shared/ChatModes";
import { Platform } from "../../shared/Platform";
import { showTime } from "../time";
import { type ChatCommand, type CommandResult, parseCommand } from "./chatCommands";

/** Los modos que cambian con un comando: «Modo lento: 30 s». */
function modesText(modes: Partial<ChatModes>) {
    const { slow, followers, subscribers, emotes, unique } = modes;
    const texts: string[] = [];

    if (slow !== undefined) {
        texts.push(
            slow === null ? t("moderationLog.label.slowoff") : t("moderationLog.label.slowFor", { duration: showTime(slow) })
        );
    }
    if (followers !== undefined) {
        texts.push(
            followers === null
                ? t("moderationLog.label.followersoff")
                : followers === 0
                  ? t("moderationLog.label.followers")
                  : t("moderationLog.label.followersFor", { duration: showTime(followers * 60) })
        );
    }
    if (subscribers !== undefined) {
        texts.push(subscribers ? t("moderationLog.label.subscribers") : t("moderationLog.label.subscribersoff"));
    }
    if (emotes !== undefined) texts.push(emotes ? t("moderationLog.label.emoteonly") : t("moderationLog.label.emoteonlyoff"));
    if (unique !== undefined) texts.push(unique ? t("moderationLog.label.uniquechat") : t("moderationLog.label.uniquechatoff"));

    return texts.join(" · ");
}

/** Lo que ha cambiado, con su contenido; undefined en lo que no lo tiene. */
function contentText(command: ChatCommand, { platform }: CommandResult): string | undefined {
    switch (command.kind) {
        case "title":
            return t("command.outcome.title", { text: command.text });
        case "say":
            return t("command.outcome.say", { text: command.text });
        case "announcement":
            return platform === Platform.Kick
                ? t("command.outcome.announcementAsMessage", { text: command.text })
                : t("command.outcome.announcement", { text: command.text });
        case "pin":
            return t("command.outcome.pin", { text: command.text });
        case "modes":
            return modesText(command.modes) || undefined;
        case "warn":
            return t("command.outcome.warn", { user: command.user, reason: command.reason });
        case "ban":
            return command.reason ? t("command.outcome.ban", { user: command.user, reason: command.reason }) : undefined;
        case "timeout": {
            const values = { user: command.user, duration: showTime(command.seconds) };

            return command.reason
                ? t("command.outcome.timeoutReason", { ...values, reason: command.reason })
                : t("command.outcome.timeout", values);
        }
        case "marker":
            return command.note ? t("command.outcome.marker", { text: command.note }) : undefined;
        default:
            return undefined;
    }
}

/** Lo que ha hecho un comando sin contenido, cuando no lo dice el servidor (los que llegan de Wavyn - Moderation). */
function plainText(command: ChatCommand, { category }: CommandResult): string {
    switch (command.kind) {
        case "category":
            return t("command.outcome.category", { name: category ?? command.text });
        case "shield":
            return command.active ? t("desktop.commands.shieldOn") : t("desktop.commands.shieldOff");
        case "clear":
            return t("desktop.commands.chatCleared");
        case "ban":
            return t("desktop.commands.banned", { user: command.user });
        case "unban":
            return t("desktop.commands.sSanctionRemoved", { user: command.user });
        case "shoutout":
            return t("desktop.commands.shoutoutToSent", { channel: command.channel });
        case "marker":
            return t("desktop.commands.markerCreated");
        case "commercial":
            return t("desktop.commands.sAdBreak", { length: command.length });
        case "raid":
            return t("desktop.commands.raidToReadyItStartsIn90", { channel: command.channel });
        case "unraid":
            return t("desktop.commands.raidCanceled");
        case "vip":
            return command.on
                ? t("desktop.commands.vipOn", { user: command.user })
                : t("desktop.commands.vipOff", { user: command.user });
        case "mod":
            return command.on
                ? t("desktop.commands.modOn", { user: command.user })
                : t("desktop.commands.modOff", { user: command.user });
        case "clip":
            return t("command.outcome.clip");
        default:
            return t("commandReply.done");
    }
}

/** Lo que ha hecho un comando (como se escribió: «/title Hola») en una plataforma donde ha salido bien. */
export function commandOutcome(text: string, result: CommandResult): string {
    const command = parseCommand(text);

    // Uno de una versión más nueva
    if ("error" in command) return result.message ?? t("commandReply.done");

    return contentText(command, result) ?? result.message ?? plainText(command, result);
}
