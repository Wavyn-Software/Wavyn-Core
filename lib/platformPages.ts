// lib/platformPages.ts

/**
 * Las páginas de Twitch y Kick donde se hace algo que no dejan hacer desde otra aplicación, y el tamaño de su ventana. Las
 * aplicaciones las abren en una ventana suya, y no en el navegador: las mismas que en desktop/platform.rs.
 */
const PAGES = [
    {
        url: /^https:\/\/(www\.twitch\.tv|kick\.com|dashboard\.twitch\.tv|dashboard\.kick\.com)\/popout\//,
        size: "width=460,height=760"
    },
    { url: /^https:\/\/dashboard\.(twitch\.tv|kick\.com)(\/|$)/, size: "width=1200,height=800" }
];

const findPage = (url: string) => PAGES.find(page => page.url.test(url));

export const isPlatformPage = (url: string) => findPage(url) !== undefined;

/** El chat de Twitch de un canal, donde están los puntos del usuario y las recompensas para canjearlos. */
export const pointsUrl = (login: string) => `https://www.twitch.tv/popout/${encodeURIComponent(login)}/chat?popout=`;

/**
 * Abre una página: las de las plataformas, cada una en su ventana (si ya está abierta, en la misma); las demás, en una
 * pestaña. Devuelve si se ha abierto la ventana: en la de las aplicaciones (con `window.ipc`), siempre, porque la crean ellas
 * y el navegador no lo sabe.
 */
export function openPage(url: string): boolean {
    const page = findPage(url);

    if (!page) {
        window.open(url, "_blank", "noopener");
        return false;
    }

    const opened = window.open(url, `wavyn-${url.replace(/\W+/g, "-")}`, `popup,${page.size}`);

    return opened !== null || "ipc" in window;
}
