// components/MultiChat/CommandReply.tsx

import { motion } from "framer-motion";
import { CircleCheck, CircleX, CornerDownRight, ExternalLink, ShieldCheck, Terminal } from "lucide-react";

import { t } from "../../i18n";
import PlatformBadge from "../MultiChat/PlatformBadge";

import type { CommandResult } from "../../lib/chat/chatCommands";
import { commandOutcome } from "../../lib/chat/commandOutcome";

/** Un comando del Multi Chat, o de un moderador en Wavyn - Moderation, y lo que hizo en cada plataforma. */
export interface CommandReplyEntry {
    id: string;
    timestamp: number;
    command: string;
    results: CommandResult[];
    /** Quién lo ha hecho, si ha sido desde Wavyn - Moderation. */
    author?: string;
}

interface Props {
    entry: CommandReplyEntry;
    onOpenLink: (url: string) => void;
}

/** El texto de un resultado: lo hecho, o por qué no se pudo. */
function resultText(command: string, result: CommandResult) {
    if (result.success) return commandOutcome(command, result);

    return result.error ?? (result.link ? t("commandReply.doItFromItsChat") : t("commandReply.itFailed"));
}

/**
 * La respuesta a un comando en el Multi Chat: el comando y, debajo, las plataformas donde se ha hecho y las que no.
 * Solo se ve aquí: no se envía al chat del directo.
 */
export default function CommandReply({ entry, onOpenLink }: Readonly<Props>) {
    return (
        <motion.div
            layout="position"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`multi-chat-panel__message multi-chat-panel__command-reply${entry.author ? " multi-chat-panel__command-reply--remote" : ""}`}
        >
            <div className="multi-chat-panel__command-reply-command">
                {entry.author ? (
                    <>
                        <ShieldCheck size={14} />
                        <strong>{entry.author}</strong>
                    </>
                ) : (
                    <Terminal size={14} />
                )}
                <code>{entry.command}</code>
                <span className="multi-chat-panel__command-reply-label">
                    {entry.author ? t("commandReply.fromModeration") : t("commandReply.onlyYouCanSeeThis")}
                </span>
            </div>

            <ul className="multi-chat-panel__command-reply-results">
                {entry.results.map(result => {
                    const link = result.link;

                    return (
                        <li
                            key={result.platform}
                            className={`multi-chat-panel__command-reply-result multi-chat-panel__command-reply-result--${result.success ? "success" : "error"}`}
                        >
                            <CornerDownRight
                                size={13}
                                className="multi-chat-panel__command-reply-arrow"
                            />
                            <PlatformBadge platform={result.platform} />
                            {result.success ? (
                                <CircleCheck
                                    size={14}
                                    className="multi-chat-panel__command-reply-status"
                                />
                            ) : (
                                <CircleX
                                    size={14}
                                    className="multi-chat-panel__command-reply-status"
                                />
                            )}
                            <span>{resultText(entry.command, result)}</span>
                            {link && (
                                <button
                                    type="button"
                                    onClick={() => onOpenLink(link)}
                                >
                                    {result.success ? t("chatComposer.open") : t("commandReply.openItsChat")}
                                    <ExternalLink size={12} />
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </motion.div>
    );
}
