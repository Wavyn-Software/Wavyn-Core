<div align="center">

<a href="README.md"><img src="docs/readme/flags/en-active.svg" height="28" alt="English"></a> <a href="docs/readme/README.es.md"><img src="docs/readme/flags/es.svg" height="28" alt="Español"></a>

<img src="icons/Wavyn-Core.png" alt="Wavyn - Core logo" width="112">

# Wavyn - Core

The components, hooks, models and styles shared by the Wavyn apps.

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-green?style=for-the-badge)](LICENSE)

[![Wavyn - APP](https://img.shields.io/badge/Wavyn_--_APP-7a5cff?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Wavyn-Software/Wavyn-APP)
[![Wavyn - Moderation](https://img.shields.io/badge/Wavyn_--_Moderation-a04bff?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Wavyn-Software/Wavyn-Moderation)
[![Wavyn - Droid](https://img.shields.io/badge/Wavyn_--_Droid-0f8a68?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Wavyn-Software/Wavyn-Droid)

</div>

[Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP),
[Wavyn - Moderation](https://github.com/Wavyn-Software/Wavyn-Moderation) and
[Wavyn - Droid](https://github.com/Wavyn-Software/Wavyn-Droid) use this package to share the same design without copying code. It
is made for them: it can change without notice and it isn't published on npm.

## Usage

```bash
pnpm add github:Wavyn-Software/Wavyn-Core
```

Each file is imported by its path:

```ts
import Select from "@wavyn/core/components/ui/Select";
import { useToast } from "@wavyn/core/toast/ToastContext";
import { Platform } from "@wavyn/core/shared/Platform";
```

```scss
// src/styles/main.scss, before the styles of the app
@use "@wavyn/core/styles";

// In the other style files
@use "@wavyn/core/styles/variables" as *;
@use "@wavyn/core/styles/mixins" as *;
```

The package is uncompiled source code: each app compiles it with its own Vite. To have a single copy of React, the app needs the
packages in `peerDependencies`, and has to list them in `resolve.dedupe` (`vite.config.ts`) and in `paths` (`tsconfig.json`).
The [`vite.config.ts` of Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP/blob/dev/vite.config.ts) is an example.

## Contents

| Folder | What is in it |
| --- | --- |
| `i18n` | The translations of all the apps. |
| `components/ui` | Basic pieces: Select, Modal, Toast, Skeleton, Pagination, ColorPicker... |
| `components/Layout`, `components/Panel` | Headers, tooltips, and the sections and fields of the panels. |
| `components/MultiChat` | The whole chat view (`ChatView`), messages, message box, emote picker, user card, polls, Kick rewards and stream information. |
| `components/Moderation` | History, chat modes, blocked terms and unban requests. |
| `components/Activity` | The rows and days of the activity feed. |
| `components/Tutorial` | The step-by-step tutorial of a page (`PageHeader` takes it): it opens the first time, and a button repeats it. The pictures go in `public/tutorial/<language>` of each app. |
| `components/Update` | The update page and the changes in each version. |
| `components/Icons` | The brand icons. |
| `desktop` | The window that installs, updates and uninstalls the apps (`setup.rs`, `setup.html`), which each one compiles in its desktop part. |
| `toast` | `ToastProvider` and `useToast`. |
| `hooks` | Tooltips, dropdown position, the color of an image and pausing the chat scroll. |
| `lib` | Colors, API calls and, in `lib/chat`, the chat logic: commands, fragments, moderation, replies... |
| `shared` | The common models: platforms, messages, polls, redemptions, moderation history... |
| `services`, `config` | 7TV emotes and external addresses. |
| `styles` | Variables, mixins and the styles of everything above. |
| `icons` | The icon of each project and of the organization (`Wavyn-Software`). They are drawn by `scripts/icons.py`, which also copies them into an app. |

## Translations

All the apps use the same system. It lives here, with their texts, in `i18n/locales/<language>`:

| File | Texts |
| --- | --- |
| `core.json` | The common ones. |
| `wavyn-app.json` | The ones of Wavyn - APP (`app.*`). |
| `wavyn-moderation.json` | The ones of Wavyn - Moderation (`moderation.*`). |
| `wavyn-droid.json` | The ones of Wavyn - Droid (`droid.*`). |

```tsx
import useTranslation from "@wavyn/core/i18n/useTranslation";

const { t, formatDate, setLocale } = useTranslation();

t("common.cancel"); // Cancel
t("changelog.changes", { count: 3 }); // 3 changes (keys changelog.changes_one and changelog.changes_other)
```

Outside components, import `t` from `@wavyn/core/i18n`. Changing the language mounts the page again, so the texts in the
constants of a module have to be getters or functions.

The language is chosen in the installer or in the settings (`components/ui/LanguageSelect`). The desktop app stores it in the
Windows registry and serves the page with it in `<html lang>`, where the system reads it. The Rust part uses these same files
(`desktop/src/i18n.rs`, keys `desktop.*`, `app.desktop.*`, `moderation.desktop.*` and `droid.desktop.*`).

Spanish is the source language. Add a new text to `es` first; if another language doesn't have it, it is shown in Spanish. To
add a language, create its folder and list it in `LOCALES` and `MESSAGES` (`i18n/index.ts`). `pnpm locales` reports what is
missing, and fails if there are unknown keys or the `{data}` doesn't match.

The changelog of each app is in its `changelog` folder: one file for each series (`1.9.json`, with 1.9.0, 1.9.1...) and `index.json`,
with the list of series. In each version, `description` is in Spanish and the other languages go in `translations`:

```json
{ "version": "1.8.0", "description": "...", "translations": { "en": "..." } }
```

`scripts/changelog.mjs` writes it for each version: Spanish comes from the subject of the commits, and English from their
`Changelog-en: ...` line, at the end of the message.

## Development

```bash
git clone https://github.com/Wavyn-Software/Wavyn-Core.git
cd Wavyn-Core
pnpm install
pnpm typecheck
pnpm locales
pnpm test
```

To try a change in an app before pushing it, with the two folders side by side, run `pnpm add ../Wavyn-Core` in the app. When
you finish, go back to the GitHub version with `pnpm add github:Wavyn-Software/Wavyn-Core`.

A change here affects every app, so run `pnpm typecheck` and `pnpm build` in each one. Each app pins the commit it uses in its
lockfile; to get the latest one, `pnpm update @wavyn/core`.

Imports inside the package are relative. What only one app needs stays in that app.

## Use of AI

Wavyn started as code written by hand, and it goes on with the help of AI:

| Without AI | With AI |
| --- | --- |
| The idea and the first tools for OBS. | Refactoring, optimizing and fixing the code. |
| The initial code of Wavyn - APP. | Programming new features and their tests. |
| Deciding what is made and how it has to work. | The translations of the texts. |
| Trying it in the app and asking for changes. | The documentation, the READMEs, the website and the changelog. |
| Approving each version. | The Wavyn Software logo and the images for social media. |

This package came out of [Wavyn - APP](https://github.com/Wavyn-Software/Wavyn-APP), the app that started as code written by hand, and it has been split off and extended
with the help of AI.

AI makes mistakes, in translations too. If you find a bug or a text that sounds odd, [report it](https://github.com/Wavyn-Software/Wavyn-Core/issues).

## License

[GPL-3.0](LICENSE). The Wavyn name and logo, and the trademarks of other platforms, are not included.
