# Pendiente

Lo que falta para que Wavyn-APP y Wavyn-Moderation compartan todo el Multi Chat desde Wavyn-Core. El diseño que manda es el de Wavyn-APP; lo que cambia entre apps va por props (como `updateMethod`, `reconnect`, `layout` o `renderExtra`).

## Hecho

- Comandos del chat: se leen en la página (`lib/chat/chatCommands.ts`) y las dos partes Rust reciben el comando ya leído.
- Sugerencias, comandos con barra, respuesta a los comandos (CommandReply) y campo para escribir (ChatComposer), con lo que solo puede hacer el dueño del canal marcado.
- Información del directo (StreamInfoSection), con un modelo común (`shared/StreamInfo.ts`); la búsqueda de categorías devuelve lo mismo en las dos apps (`image`).
- Modos del chat (`components/Moderation/ChatModesSection.tsx`), en panel o en columnas.

Cada app conserva solo sus llamadas a su servidor (servicios `ChatSendService`, `ChatCommandService`, `StreamInfoService`...): APP actúa con la cuenta conectada; Moderation, en el canal de cada plataforma.

## Multi Chat: lo que falta

### Registro de moderación (hay que decidir el diseño)

- APP: una página (`src/routes/(panel)/panel/moderation/page.tsx`) con un icono y una etiqueta por acción (`lib/chat/moderationLog.ts`, `describeAction`, modelo `shared/models/ModerationLogEntry`).
- Moderation: un historial con frases («Fulano ha baneado a…», `describeEntry`), categorías, filtros, canjes de recompensas y lectura de los avisos de Twitch en directo (`parseModerate`), con `shared/ModerationLog.ts`, `hooks/useModerationLog.ts`, `ModerationLogList.tsx`, `LogEntries.tsx` y `HistoryModule.tsx`.
- Hay que elegir cómo se ve (iconos de APP, frases de Moderation o las dos cosas) y unir el modelo de datos, que el servidor (server-backend) ya comparte para el historial.

### Acciones del chat y ficha de usuario

- `components/MultiChat/useMultiChatActions.ts`: mensaje fijado, responder, AutoMod y moderar. Casi lo mismo en las dos, pero con diferencias de comportamiento que hay que decidir:
  - Al advertir, APP quita el mensaje del chat y Moderation avisa con un toast.
  - APP borra también los avisos de Twitch con mensaje (renovaciones, anuncios); Moderation no.
  - Los mensajes retenidos por AutoMod llegan a APP por su socket (`useEvent`) y a Moderation con el chat.
  - Se podría llevar al core con las llamadas de cada app como parámetros, como se hizo con ChatComposer.
- `components/MultiChat/useUserCard.ts`: APP pide la ficha entera (`/api/chat/user`); Moderation pide los datos del usuario (`/api/viewer`) y sus sanciones (del registro de moderación) por separado. Depende del registro de moderación.

### Solo en una app

- Moderation: `ChatView.tsx`, `MultiChatPanel.tsx`, `PlatformToggles.tsx` y `hooks/useLiveChat.ts`. APP: `MultiChatTextSection.tsx` y `hooks/useMultiChat.ts`. Ver si APP debería usar `ChatView` y `PlatformToggles` desde el core.

## Fuera del Multi Chat

- Crear el secreto `WAVYN_CORE_TOKEN` en los repositorios de Wavyn-APP y Wavyn-Moderation (el paso "Dar acceso a Wavyn-Core" de `auto-version-bump.yml` lo necesita para descargar el core).
- server-backend: mongodb 8 necesita Node 22.24 o superior en producción.
- `pnpm lint` de Wavyn-APP no funciona: typescript-eslint aún no admite TypeScript 7.

## Cómo probar un cambio del core sin subirlo

1. En la app, enlazar `node_modules/@wavyn/core` a la carpeta del core (unión de directorio).
2. `pnpm typecheck` y `pnpm build` en las dos apps.
3. Subir el core y hacer `pnpm update @wavyn/core` en cada app, que vuelve a instalarlo desde GitHub. Volver a compilar: con el enlace, una dependencia que solo tiene el core (como pasó con `react-colorful`) no da error.
