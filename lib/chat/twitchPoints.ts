// lib/chat/twitchPoints.ts

/** Con esta marca, las aplicaciones abren la página en una ventana suya y no en el navegador (desktop/src/window.rs). */
const IN_APP = "#wavyn-points";

/** El chat de Twitch de un canal, donde están los puntos del usuario y las recompensas para canjearlos. */
export const pointsUrl = (login: string) => `https://www.twitch.tv/popout/${encodeURIComponent(login)}/chat?popout=${IN_APP}`;

export const isPointsUrl = (url: string) => url.startsWith("https://www.twitch.tv/popout/") && url.endsWith(IN_APP);

/** Abre esa página. */
export const openPoints = (login: string) => void window.open(pointsUrl(login), "wavyn-points", "popup,width=420,height=760");
