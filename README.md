<div align="center">

# Wavyn-Core

Los componentes, hooks, modelos y estilos que comparten las aplicaciones de Wavyn.

[![Licencia: GPL-3.0](https://img.shields.io/badge/licencia-GPL--3.0-green?style=for-the-badge)](LICENSE)

</div>

[Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP) y
[Wavyn - Moderation](https://github.com/Wavyn-Software/Wavyn-Moderation) usan este paquete para tener el mismo diseño sin
copiar código. Está pensado para ellas: puede cambiar sin avisar y no se publica en npm.

## Uso

```bash
pnpm add github:Wavyn-Software/Wavyn-Core
```

Cada archivo se importa por su ruta:

```ts
import Select from "@wavyn/core/components/ui/Select";
import { useToast } from "@wavyn/core/toast/ToastContext";
import { Platform } from "@wavyn/core/shared/Platform";
```

```scss
// src/styles/main.scss, antes que los estilos de la app
@use "@wavyn/core/styles";

// En los demás archivos de estilos
@use "@wavyn/core/styles/variables" as *;
@use "@wavyn/core/styles/mixins" as *;
```

El paquete es código fuente sin compilar: lo compila cada app con su Vite. Para que haya una sola copia de React, la app
necesita los paquetes de `peerDependencies`, y ponerlos en `resolve.dedupe` (`vite.config.ts`) y en `paths` (`tsconfig.json`).
El [`vite.config.ts` de Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP/blob/dev/vite.config.ts) sirve de ejemplo.

## Contenido

| Carpeta | Qué hay |
| --- | --- |
| `components/ui` | Piezas básicas: Select, Modal, Toast, Skeleton, Pagination, ColorPicker... |
| `components/Layout`, `components/Panel` | Cabeceras, tooltips, secciones y campos de los paneles. |
| `components/MultiChat` | Mensajes, campo para escribir, ficha del usuario, encuestas, recompensas de Kick e información del directo. |
| `components/Moderation` | Historial, modos del chat, términos bloqueados y solicitudes de desbaneo. |
| `components/Activity` | Las filas y los días del feed de actividad. |
| `components/Update` | La página de actualización y los cambios de cada versión. |
| `components/Icons` | Los iconos de marcas. |
| `toast` | `ToastProvider` y `useToast`. |
| `hooks` | Tooltips, posición de los desplegables, color de una imagen y pausa del desplazamiento del chat. |
| `lib` | Colores, llamadas a la API y, en `lib/chat`, la lógica del chat: comandos, fragmentos, moderación, respuestas... |
| `shared` | Los modelos comunes: plataformas, mensajes, encuestas, canjes, historial de moderación... |
| `services`, `config` | Los emotes de 7TV y las direcciones externas. |
| `styles` | Variables, mixins y los estilos de todo lo anterior. |

## Desarrollo

```bash
git clone https://github.com/Wavyn-Software/Wavyn-Core.git
cd Wavyn-Core
pnpm install
pnpm typecheck
```

Para probar un cambio en una app antes de subirlo, con las dos carpetas juntas, ejecuta en la app `pnpm add ../Wavyn-Core`.
Al terminar, vuelve a la versión de GitHub con `pnpm add github:Wavyn-Software/Wavyn-Core`.

Un cambio aquí afecta a todas las aplicaciones, así que hay que pasar `pnpm typecheck` y `pnpm build` en cada una. Cada app
fija en su lockfile el commit que usa; para traer el último, `pnpm update @wavyn/core`.

Los imports dentro del paquete son relativos. Lo que solo necesita una aplicación se queda en ella.

## Licencia

[GPL-3.0](LICENSE). El nombre y el logo de Wavyn, y las marcas de otras plataformas, no están incluidos.
