# Wavyn-Core

Componentes, hooks, modelos y estilos comunes de las aplicaciones de Wavyn: **Wavyn - APP**, **Wavyn - Moderation** y las
que vengan. Así todas tienen el mismo diseño, el de Wavyn - APP, sin copiar código entre repos.

## Uso

En la app:

```jsonc
// package.json
"dependencies": {
    "@wavyn/core": "github:Wavyn-Software/Wavyn-Core"
}
```

El lockfile de la app fija el commit. Tras subir un cambio del core a `main`, en cada app: `pnpm update @wavyn/core`.
Mientras este repositorio sea privado, GitHub Actions necesita en cada app el secreto `WAVYN_CORE_TOKEN` (un token con
permiso de lectura de su contenido); si es público, no hace falta.

```ts
import Select from "@wavyn/core/components/ui/Select";
import { useToast } from "@wavyn/core/toast/ToastContext";
import { Platform } from "@wavyn/core/shared/Platform";
```

```scss
// src/styles/main.scss
@use "@wavyn/core/styles";

// En los estilos de la app
@use "@wavyn/core/styles/variables" as *;
@use "@wavyn/core/styles/mixins" as *;
```

El core es código fuente y se compila con la app. Para que use el React de la app y no el suyo, cada app tiene en
`vite.config.ts` un `resolve.dedupe` y en `tsconfig.json` unos `paths` con los paquetes del core (ver `peerDependencies`).

## Contenido

| Carpeta                 | Qué hay                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `components/ui`         | Select, Modal, ConfirmModal, ConfirmButton, Toast, Skeleton, Loading, NumberInput, Pagination, ColorPicker, CopyButton |
| `components/Layout`     | AppTooltip, PageHeader                                                                      |
| `components/Panel`      | PanelSection, HeaderToggle, PlatformTabs, Fields, AlignmentButtons, ResetButton             |
| `components/Update`     | Página de actualización y changelog                                                         |
| `components/Icons`      | SimpleIconComponent                                                                         |
| `components/MultiChat`  | Mensaje del chat, ficha del usuario, barra de respuesta, modales de moderación y de fijar, insignia y logo de plataforma |
| `toast`                 | ToastProvider y useToast                                                                    |
| `hooks`                 | useTooltip, useDropdownPosition, useImageColor, useChatScrollPause                          |
| `lib`                   | Colores, `apiRequest` y, en `lib/chat`, fragmentos, plataformas, moderación, fijar, respuestas, avisos y ficha del usuario |
| `shared`                | Platform, Alignment y los modelos del chat (ChatMessage, AutoMod, encuestas, recompensas de Kick, desbaneos, modos, canjes) |
| `services`, `config`    | Emotes de 7TV y las URL externas comunes (emojis, 7TV)                                      |
| `styles`                | Variables, mixins, scrollbar y los estilos de todo lo anterior                              |

## Comprobar

```bash
pnpm i
pnpm typecheck
```

Y, en cada app, `pnpm typecheck` y `pnpm build`.

Para probar un cambio en una app antes de subirlo: `pnpm add ../Wavyn-Core` en la app, y al terminar volver a la
dependencia de GitHub (`pnpm add github:Wavyn-Software/Wavyn-Core`).

## Licencia

[GPL-3.0](LICENSE). El nombre y el logo de Wavyn, y las marcas de otras plataformas, no están incluidos.
