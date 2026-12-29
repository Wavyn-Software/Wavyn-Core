# Pendiente

Wavyn-APP y Wavyn-Moderation comparten el Multi Chat desde Wavyn-Core. El diseño que manda es el de Wavyn-APP; lo que cambia entre apps va por props (como `updateMethod`, `reconnect`, `layout` o `renderExtra`).

Cada app conserva solo sus llamadas a su servidor (servicios y adaptadores pequeños): APP actúa con la cuenta conectada; Moderation, en el canal de cada plataforma.

## Fuera del Multi Chat

- server-backend: mongodb 8 necesita Node 22.24 o superior en producción.
- `pnpm lint` de Wavyn-APP usa la API de TypeScript 6 (`@typescript/typescript6`) porque typescript-eslint aún no admite la 7.

## Cómo probar un cambio del core sin subirlo

1. En la app, enlazar `node_modules/@wavyn/core` a la carpeta del core (unión de directorio).
2. `pnpm typecheck` y `pnpm build` en las dos apps.
3. Subir el core y hacer `pnpm update @wavyn/core` en cada app, que vuelve a instalarlo desde GitHub. Volver a compilar: con el enlace, una dependencia que solo tiene el core (como pasó con `react-colorful`) no da error.
