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

Hoy todos los textos están en español, escritos en el código.

- [ ] Sistema de traducciones en el core, con los textos de todos los idiomas (`locales`) también aquí: los comunes y los de cada app. El español es el idioma de partida y el que se usa si falta una traducción.
- [ ] Pasar los textos de la interfaz al sistema: los componentes del core, Wavyn-APP y Wavyn-Moderation. También las fechas y los números, que ahora tienen el formato español.
- [ ] Los textos de la parte de Rust (`desktop/`: bandeja, notificaciones y errores de la API), con los mismos `locales`.
- [ ] Instalador (`installer/wavyn.nsi`): que pida el idioma al instalar y lo guarde para la app. Las actualizaciones son silenciosas: no deben preguntar ni cambiar el idioma elegido.
- [ ] Ajustes: poder cambiar el idioma, con efecto al momento. En Wavyn-APP, en `/settings`; Wavyn-Moderation no tiene esa página, hay que decidir dónde.

## Fuera del Multi Chat

- server-backend: mongodb 8 necesita Node 22.24 o superior en producción.
- `pnpm lint` de Wavyn-APP no funciona: typescript-eslint aún no admite TypeScript 7.

## Cómo probar un cambio del core sin subirlo

1. En la app, enlazar `node_modules/@wavyn/core` a la carpeta del core (unión de directorio).
2. `pnpm typecheck` y `pnpm build` en las dos apps.
3. Subir el core y hacer `pnpm update @wavyn/core` en cada app, que vuelve a instalarlo desde GitHub. Volver a compilar: con el enlace, una dependencia que solo tiene el core (como pasó con `react-colorful`) no da error.
