# Pendiente

Wavyn-APP y Wavyn-Moderation comparten el Multi Chat desde Wavyn-Core. El diseño que manda es el de Wavyn-APP; lo que cambia entre apps va por props (como `updateMethod`, `reconnect`, `layout` o `renderExtra`).

Cada app conserva solo sus llamadas a su servidor (servicios y adaptadores pequeños): APP actúa con la cuenta conectada; Moderation, en el canal de cada plataforma.

## Fuera del Multi Chat

-   `pnpm lint` de Wavyn-APP usa la API de TypeScript 6 (`@typescript/typescript6`) porque typescript-eslint aún no admite la 7.

## Cuando las plataformas lo permitan en su API

Lo que hoy no dejan hacer desde otra aplicación. Mientras tanto se abre su página en una ventana (`lib/platformPages.ts`) o se avisa. Revisar de vez en cuando los cambios de sus API, y al hacerlo quitarlo de aquí. Lo de una sola app está en su `TODO.md`.

### Twitch

-   [ ] Ver los puntos que tiene el usuario en un canal y canjear recompensas desde el Multi Chat. Ahora, el botón «Puntos» abre su chat.

### Kick

-   [ ] Ver y cambiar los modos del chat (lento, solo seguidores...).
-   [ ] Fijar mensajes y vaciar el chat.
-   [ ] Anuncios destacados: ahora se envían como un mensaje normal.
-   [ ] Encuestas y predicciones.
-   [ ] Términos bloqueados y solicitudes de desbaneo.
-   [ ] Editar y borrar las recompensas que no ha creado Wavyn.
-   [ ] Los emotes y los datos de los usuarios en el canal, que salen de su web y no de su API.
-   [ ] Los puntos del usuario y canjear recompensas.

### YouTube

-   [ ] Fijar mensajes.
-   [ ] Responder a un mensaje: ahora se envía con la mención del usuario.

## Cómo probar un cambio del core sin subirlo

1. En la app, enlazar `node_modules/@wavyn/core` a la carpeta del core (unión de directorio).
2. `pnpm typecheck` y `pnpm build` en las dos apps.
3. Subir el core y hacer `pnpm update @wavyn/core` en cada app, que vuelve a instalarlo desde GitHub. Volver a compilar: con el enlace, una dependencia que solo tiene el core (como pasó con `react-colorful`) no da error.
