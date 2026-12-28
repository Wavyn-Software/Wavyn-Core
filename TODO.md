# Pendiente

Lo que falta para que Wavyn-APP y Wavyn-Moderation compartan todo el Multi Chat desde Wavyn-Core. El diseño que manda es el de Wavyn-APP; lo que cambia entre apps va por props (como `updateMethod`, `reconnect`, `layout` o `renderExtra`).

## Hecho

- Comandos del chat: se leen en la página (`lib/chat/chatCommands.ts`) y las dos partes Rust reciben el comando ya leído.
- Sugerencias, comandos con barra, respuesta a los comandos (CommandReply) y campo para escribir (ChatComposer), con lo que solo puede hacer el dueño del canal marcado.
- Información del directo (StreamInfoSection), con un modelo común (`shared/StreamInfo.ts`); la búsqueda de categorías devuelve lo mismo en las dos apps (`image`).
- Modos del chat (`components/Moderation/ChatModesSection.tsx`), en panel o en columnas.
- Historial de moderación (`components/Moderation/ModerationLogList.tsx`): por días, con el icono y el color de APP y las frases de Moderation; las mismas categorías en las dos apps (sanciones, mensajes y ajustes). Los estilos de las listas de eventos (`activity-feed`) están en el core.
- Acciones del chat (`components/MultiChat/useMultiChatActions.ts`): mensaje fijado, responder, AutoMod y moderar. Al advertir, el mensaje se queda y se confirma con un aviso.

Cada app conserva solo sus llamadas a su servidor (servicios y adaptadores pequeños): APP actúa con la cuenta conectada; Moderation, en el canal de cada plataforma.

## Multi Chat: lo que falta

### Ficha de usuario: cómo se piden sus datos

- El componente (`UserCard`) ya es del core. `useUserCard.ts` de cada app solo pide los datos: APP, la ficha entera (`/api/chat/user`); Moderation, los datos del usuario (`/api/viewer`) y sus sanciones (del historial) por separado.
- Si se quiere un solo hook, iría al core con la llamada de cada app como parámetro, como las acciones del chat.

### La página del Multi Chat

- Moderation la tiene repartida en `ChatView.tsx`, `MultiChatPanel.tsx` y `PlatformToggles.tsx` (con `hooks/useLiveChat.ts`); APP, en `src/routes/(panel)/panel/multi-chat/page.tsx` (con `MultiChatTextSection.tsx` y `hooks/useMultiChat.ts`).
- Los chats se leen de forma distinta (APP, por el socket de su servidor; Moderation, conectándose a cada chat desde la página). Se podría llevar al core la vista del chat (la lista de mensajes con sus avisos, el mensaje fijado, AutoMod, las respuestas y el campo para escribir) y dejar en cada app de dónde llegan los mensajes.

### La actividad (los eventos)

- APP tiene su feed de actividad (`src/routes/(panel)/panel/activity-feed/page.tsx`) y Moderation su lista (`ActivityList.tsx`, con estilos `moderation-activity`). Los estilos de APP ya están en el core: falta unir el componente.

## Idiomas (todas las aplicaciones)

- [x] Sistema de traducciones en el core (`i18n`, ver el README), con un archivo de textos común y otro por app, en español e inglés.
- [x] Los textos del core, de las dos apps y de su parte de Rust (bandeja, notificaciones y errores de la API). Los registros siguen en español.
- [x] Instalador: pide el idioma y lo guarda en el registro de Windows. Las actualizaciones no preguntan ni lo cambian.
- [x] Ajustes: el idioma se cambia al momento (`components/ui/LanguageSelect`), en `/settings` de Wavyn-APP y en los ajustes del perfil de Wavyn-Moderation.
- [x] Changelog en todos los idiomas (`scripts/changelog.mjs`), con la línea `Changelog-en: ...` de los commits. El historial también está traducido.
- [ ] Probar a mano el instalador y el cambio de idioma en las aplicaciones instaladas.

## Fuera del Multi Chat

- server-backend: mongodb 8 necesita Node 22.24 o superior en producción.
- `pnpm lint` de Wavyn-APP no funciona: typescript-eslint aún no admite TypeScript 7.

## Cómo probar un cambio del core sin subirlo

1. En la app, enlazar `node_modules/@wavyn/core` a la carpeta del core (unión de directorio).
2. `pnpm typecheck` y `pnpm build` en las dos apps.
3. Subir el core y hacer `pnpm update @wavyn/core` en cada app, que vuelve a instalarlo desde GitHub. Volver a compilar: con el enlace, una dependencia que solo tiene el core (como pasó con `react-colorful`) no da error.
