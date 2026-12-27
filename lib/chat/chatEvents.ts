// lib/chat/chatEvents.ts

import { Award, Gift, Info, type LucideIcon, Megaphone, Sparkles, Star, Users } from "lucide-react";

import type { ChatEventKind } from "../../shared/ChatMessage";

/**
 * Los avisos del chat (suscripciones, regalos, raids...): el icono y el color de cada uno, los mismos que el tipo de evento
 * al que corresponden en Wavyn - APP (feed de actividad, alertas). Bits y KICKs comparten icono pero no color.
 */
export const CHAT_EVENT_ICONS: Record<ChatEventKind, LucideIcon> = {
    subscription: Star,
    resubscription: Star,
    gift: Gift,
    "community-gift": Gift,
    raid: Users,
    bits: Sparkles,
    kicks: Sparkles,
    redemption: Award,
    announcement: Megaphone,
    other: Info
};

export const CHAT_EVENT_COLORS: Record<ChatEventKind, string> = {
    subscription: "#a77bff",
    resubscription: "#a77bff",
    gift: "#f472b6",
    "community-gift": "#f472b6",
    raid: "#f59e0b",
    bits: "#2dd4bf",
    kicks: "#53fc18",
    redemption: "#38bdf8",
    announcement: "#548cff",
    other: "#a5b0c2"
};

/** El nombre corto de cada aviso, para las listas de eventos. */
export const CHAT_EVENT_LABELS: Record<ChatEventKind, string> = {
    subscription: "Suscripción",
    resubscription: "Renovación",
    gift: "Sub regalada",
    "community-gift": "Subs regaladas",
    raid: "Raid",
    bits: "Bits",
    kicks: "KICKs",
    redemption: "Puntos",
    announcement: "Anuncio",
    other: "Aviso"
};
