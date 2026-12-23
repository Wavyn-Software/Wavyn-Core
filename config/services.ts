// config/services.ts

/**
 * Servicios externos que usa el core desde el navegador. Cada app los añade a los suyos: `{ ...CoreServicesConfig, ... }`.
 */
const CoreServicesConfig = {
    /** Imágenes de los emojis: `${twemoji}/${codePoints}.png`. */
    twemoji: "https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72",

    /** API de 7TV (emotes). */
    sevenTV: "https://7tv.io/v3"
};

export default CoreServicesConfig;
