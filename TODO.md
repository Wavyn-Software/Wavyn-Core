# Pendiente

Lo que falta para que Wavyn-APP y Wavyn-Moderation compartan todo el Multi Chat desde Wavyn-Core. El diseño que manda es el de Wavyn-APP; lo que cambia entre apps va por props (como `updateMethod`, `reconnect`, `layout` o `renderExtra`).

## Multi Chat: lógica que aún está repetida

Estas partes no solo se ven distinto: cada app habla con su parte Rust (`desktop/src/server`) de otra forma. Antes de moverlas al core hay que igualar lo que se envía y lo que se recibe.

### Comandos del campo del chat (/title, /slow, /ban...)

- APP envía el texto tal cual (`POST /api/chat/command` con `{ platforms, text }`) y lo lee su Rust (`Wavyn-APP/desktop/src/server/commands.rs`, `enum Command` y `parse`).
- Moderation lo lee en TypeScript (`Wavyn-Moderation/src/shared/ChatCommands.ts`, `parseCommand`) y envía `{ command, targets }`; su Rust lo recibe ya leído (`enum ChatCommand` con `#[serde(tag = "kind")]`).
- Plan: llevar `ChatCommands.ts` de Moderation al core (`lib/chat/chatCommands.ts`): `CHAT_COMMANDS`, `isCommand`, `suggestCommands`, `parseCommand`, `parseDuration`, `announcementColor`, `CommandResult` (con `platform: Platform`) y `OWNER_ONLY` (ahora en `slashCommands.ts` de Moderation).
- `ANNOUNCEMENT_COLORS`: en APP es una lista de objetos con nombre y color; en Moderation, solo los nombres (los objetos están en su `chatSuggestions.ts`). Quedarse con la de objetos y sacar los nombres de ella.
- En el Rust de APP: cambiar `Command` y `parse` por el `ChatCommand` deserializado de Moderation, quitar sus pruebas del lector (ya se prueban en TS, o se añaden) y adaptar `run_on` y `run`. Después, `cargo fmt --check`, `clippy` y `cargo test`.
- En el TypeScript de APP: `runChatCommand` lee el comando antes de enviarlo, como `ChatCommandService` de Moderation; cada app conserva solo su llamada (Moderation envía además el canal de cada plataforma).

### Sugerencias y comandos con barra

- `lib/chat/slashCommands.ts` y `lib/chat/chatSuggestions.ts` son casi iguales. Diferencias: los imports de comandos, `OWNER_ONLY` y `locked` (solo Moderation, para comandos que solo puede hacer el dueño del canal) y la imagen de la categoría (`category.image` en APP, `category.imageUrl` en Moderation).
- Moverlos al core cuando estén los comandos y el modelo de categorías sea el mismo.

### CommandReply

- `components/MultiChat/CommandReply.tsx` es igual en las dos; solo cambia de dónde viene `CommandResult`. Moverlo con los comandos.

### Información del directo (StreamInfoSection)

- APP: `Wavyn-APP/shared/models/StreamInfo` y `/api/stream-info` (GET/PUT). Moderation: `src/shared/StreamInfo.ts`, `/api/stream-info` y `/api/stream-info/categories`, con el canal de cada plataforma.
- Los modelos no son iguales (como `image` frente a `imageUrl` en las categorías). Hay que igualar el modelo en las dos partes Rust y en TS, llevarlo a `shared/StreamInfo.ts` del core y luego el componente, con props para lo que cambie (el canal en Moderation, sus sugerencias de categorías).
- Los estilos de Moderation `stream-info__platform h3 small`, `stream-info__suggestions` y `stream-info__suggestion--active` (en su `_MultiChatPanel.scss`) irían al core si APP acaba teniendo lo mismo.

### Campo del chat (ChatComposer)

- APP 737 líneas, Moderation 757. Depende de los comandos, las sugerencias y los servicios de envío (`ChatSendService`, `ChatReplyService`, `ChatPinService`, `ChatModerationService`), que también son distintos (Moderation envía el canal).
- El estilo de Moderation `multi-chat-panel__command--locked` va con `locked`.

### Acciones y ficha de usuario

- `components/MultiChat/useMultiChatActions.ts` (APP 285, Moderation 259) y `useUserCard.ts` (APP 38, Moderation 62). Usan los servicios de cada app. Se pueden llevar al core si los servicios se pasan como parámetros, o si las llamadas son las mismas.

### Modos del chat

- APP `components/MultiChat/ChatModesSection.tsx` y Moderation `components/Moderation/ChatModesModule.tsx` (que ya usa `PlatformTitle`). Comparar y unir con `layout` como las otras secciones.

### Registro de moderación

- APP `lib/chat/moderationLog.ts` (93 líneas). Moderation `lib/chat/moderationLog.ts` (133), `shared/ModerationLog.ts`, `hooks/useModerationLog.ts` y `components/Moderation/ModerationLogList.tsx`. Unir el modelo y la forma de mostrarlo.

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
