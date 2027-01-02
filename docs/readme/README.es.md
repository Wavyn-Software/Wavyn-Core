<div align="center">

<a href="../../README.md"><img src="flags/en.svg" height="28" alt="English"></a> <a href="README.es.md"><img src="flags/es-active.svg" height="28" alt="Español"></a>

<img src="../../icons/Wavyn-Core.png" alt="Logo de Wavyn - Core" width="112">

# Wavyn - Core

Los componentes, hooks, modelos y estilos que comparten las aplicaciones de Wavyn.

[![Licencia: GPL-3.0](https://img.shields.io/badge/licencia-GPL--3.0-green?style=for-the-badge)](../../LICENSE)

[![Wavyn - APP](https://img.shields.io/badge/Wavyn_--_APP-7a5cff?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Wavyn-Software/Wavyn-APP)
[![Wavyn - Moderation](https://img.shields.io/badge/Wavyn_--_Moderation-a04bff?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Wavyn-Software/Wavyn-Moderation)
[![Wavyn - Droid](https://img.shields.io/badge/Wavyn_--_Droid-0f8a68?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Wavyn-Software/Wavyn-Droid)

</div>

[Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP),
[Wavyn - Moderation](https://github.com/Wavyn-Software/Wavyn-Moderation) y
[Wavyn - Droid](https://github.com/Wavyn-Software/Wavyn-Droid) usan este paquete para tener el mismo diseño sin copiar código. Está pensado para ellas: puede cambiar sin avisar y no se publica en npm.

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
| `i18n` | Las traducciones de todas las aplicaciones. |
| `components/ui` | Piezas básicas: Select, Modal, Toast, Skeleton, Pagination, ColorPicker... |
| `components/Layout`, `components/Panel` | Cabeceras, tooltips, secciones y campos de los paneles. |
| `components/MultiChat` | La vista entera del chat (`ChatView`), mensajes, campo para escribir, selector de emotes, ficha del usuario, encuestas, recompensas de Kick e información del directo. |
| `components/Moderation` | Historial, modos del chat, términos bloqueados y solicitudes de desbaneo. |
| `components/Activity` | Las filas y los días del feed de actividad. |
| `components/Tutorial` | El tutorial por pasos de una página (lo recibe `PageHeader`): se abre la primera vez y se repite con un botón. Las imágenes van en `public/tutorial/<idioma>` de cada app. |
| `components/Update` | La página de actualización y los cambios de cada versión. |
| `components/Icons` | Los iconos de marcas. |
| `desktop` | La ventana que instala, actualiza y desinstala las aplicaciones (`setup.rs`, `setup.html`), que cada una compila en su parte de escritorio. |
| `toast` | `ToastProvider` y `useToast`. |
| `hooks` | Tooltips, posición de los desplegables, color de una imagen y pausa del desplazamiento del chat. |
| `lib` | Colores, llamadas a la API y, en `lib/chat`, la lógica del chat: comandos, fragmentos, moderación, respuestas... |
| `shared` | Los modelos comunes: plataformas, mensajes, encuestas, canjes, historial de moderación... |
| `services`, `config` | Los emotes de 7TV y las direcciones externas. |
| `styles` | Variables, mixins y los estilos de todo lo anterior. |
| `icons` | El icono de cada proyecto y el de la organización (`Wavyn-Software`). Los dibuja `scripts/icons.py`, que también los copia a una aplicación. |

## Traducciones

El sistema es el mismo para todas las aplicaciones y está aquí, con sus textos, en `i18n/locales/<idioma>`:

| Archivo | Textos |
| --- | --- |
| `core.json` | Los comunes. |
| `wavyn-app.json` | Los de Wavyn - APP (`app.*`). |
| `wavyn-moderation.json` | Los de Wavyn - Moderation (`moderation.*`). |
| `wavyn-droid.json` | Los de Wavyn - Droid (`droid.*`). |

```tsx
import useTranslation from "@wavyn/core/i18n/useTranslation";

const { t, formatDate, setLocale } = useTranslation();

t("common.cancel"); // Cancelar
t("changelog.changes", { count: 3 }); // 3 cambios (claves changelog.changes_one y changelog.changes_other)
```

Fuera de los componentes, `t` se importa de `@wavyn/core/i18n`. Al cambiar de idioma se vuelve a montar la página, así que los
textos de las constantes de un módulo tienen que ser getters o funciones.

El idioma se elige en el instalador o en los ajustes (`components/ui/LanguageSelect`). La app de escritorio lo guarda en el
registro de Windows y sirve la página con él en `<html lang>`, de donde lo toma el sistema. La parte de Rust usa estos mismos
archivos (`desktop/src/i18n.rs`, claves `desktop.*`, `app.desktop.*`, `moderation.desktop.*` y `droid.desktop.*`).

El español es el idioma de partida. Un texto nuevo se añade primero en `es`; si a otro idioma le falta, se muestra en español.
Para añadir un idioma, crea su carpeta y ponlo en `LOCALES` y `MESSAGES` (`i18n/index.ts`). `pnpm locales` avisa de lo que
falta y falla si hay claves que no existen o si cambian los `{datos}`.

El changelog de cada app está en su carpeta `changelog`: un archivo por serie (`1.9.json`, con 1.9.0, 1.9.1...) e `index.json`, con
la lista de series. En cada versión, `description` va en español y los demás idiomas, en `translations`:

```json
{ "version": "1.8.0", "description": "...", "translations": { "en": "..." } }
```

Lo escribe `scripts/changelog.mjs` en cada versión: el español sale del asunto de los commits y el inglés, de su línea
`Changelog-en: ...`, al final del mensaje.

## Desarrollo

```bash
git clone https://github.com/Wavyn-Software/Wavyn-Core.git
cd Wavyn-Core
pnpm install
pnpm typecheck
pnpm locales
pnpm test
```

Para probar un cambio en una app antes de subirlo, con las dos carpetas juntas, ejecuta en la app `pnpm add ../Wavyn-Core`.
Al terminar, vuelve a la versión de GitHub con `pnpm add github:Wavyn-Software/Wavyn-Core`.

Un cambio aquí afecta a todas las aplicaciones, así que hay que pasar `pnpm typecheck` y `pnpm build` en cada una. Cada app
fija en su lockfile el commit que usa; para traer el último, `pnpm update @wavyn/core`.

Los imports dentro del paquete son relativos. Lo que solo necesita una aplicación se queda en ella.

## Uso de IA

Wavyn empezó escrito a mano y ahora sigue con ayuda de la IA:

| Sin IA | Con IA |
| --- | --- |
| La idea y las primeras herramientas para OBS. | Refactorizar, optimizar y corregir el código. |
| El código inicial de Wavyn - APP. | Programar funciones nuevas y sus tests. |
| Decidir qué se hace y cómo tiene que funcionar. | Las traducciones de los textos. |
| Probarlo en la aplicación y pedir los cambios. | La documentación, los README, la web y el historial de cambios. |
| Dar el visto bueno a cada versión. | El logo de Wavyn Software y las imágenes para redes sociales. |

Este paquete salió de [Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP), la aplicación que empezó escrita a mano, y se ha separado y ampliado con ayuda de la IA.

La IA se equivoca, también al traducir. Si ves un error o un texto raro, [avisa](https://github.com/Wavyn-Software/Wavyn-Core/issues).

## Licencia

[GPL-3.0](../../LICENSE). El nombre y el logo de Wavyn, y las marcas de otras plataformas, no están incluidos.
