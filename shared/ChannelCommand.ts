// shared/ChannelCommand.ts

import type { CommandResult } from "../lib/chat/chatCommands";

/** Un comando que se ha hecho en el canal desde Wavyn - Moderation (GET /api/chat/commands de Wavyn - APP). */
export interface ChannelCommand {
    id: string;
    timestamp: number;
    /** Como se escribió: «/title Hola». */
    command: string;
    /** Quién lo ha hecho. */
    author: string;
    /** Las plataformas donde ha salido bien. */
    results: CommandResult[];
}
