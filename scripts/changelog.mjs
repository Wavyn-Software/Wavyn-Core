// scripts/changelog.mjs
//
// Añade una versión al changelog de una aplicación con los commits subidos, en todos los idiomas. Lo usa el workflow
// `auto-version-bump.yml` de cada una:
//
//   node node_modules/@wavyn/core/scripts/changelog.mjs --from <commit> --to <commit> --version 1.2.3 --type minor
//
// Está en la carpeta `changelog`: un archivo por serie (`1.2.json`, con 1.2.0, 1.2.1...) e `index.json`, con la lista de
// series. Con --split solo reparte en ella el CHANGELOG.json de antes, que se borra.
//
// En español se usa el asunto de cada commit. En los demás idiomas, su línea `Changelog-<idioma>` (en inglés, Changelog-en),
// que va al final del mensaje, junto a Co-Authored-By. Si falta, se avisa y se deja el asunto en español.

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const SOURCE = "es";

const TEXTS = {
    es: {
        version: "versión",
        change: "cambio",
        changes: "cambios",
        included: "Cambios de esta versión:",
        kinds: { features: "novedades", fixes: "correcciones", docs: "documentación", refactor: "mejoras del código" },
        sections: {
            features: "Novedades",
            fixes: "Correcciones",
            docs: "Documentación",
            refactor: "Mejoras del código",
            style: "Estilo",
            tests: "Pruebas",
            maintenance: "Mantenimiento",
            other: "Otros cambios"
        }
    },
    en: {
        version: "version",
        change: "change",
        changes: "changes",
        included: "Changes in this version:",
        kinds: { features: "new features", fixes: "fixes", docs: "documentation", refactor: "code improvements" },
        sections: {
            features: "New features",
            fixes: "Fixes",
            docs: "Documentation",
            refactor: "Code improvements",
            style: "Style",
            tests: "Tests",
            maintenance: "Maintenance",
            other: "Other changes"
        }
    }
};

export const LANGUAGES = Object.keys(TEXTS);

/** En el orden en que salen. */
const ICONS = { features: "✨", fixes: "🐛", docs: "📚", refactor: "♻️", style: "💄", tests: "🧪", maintenance: "🔧", other: "📝" };
const VERSION_TITLES = { major: "🚨 MAJOR", minor: "✨ MINOR", patch: "🔧 PATCH" };

const SECTION_OF = {
    feat: "features",
    feature: "features",
    add: "features",
    new: "features",
    fix: "fixes",
    bug: "fixes",
    patch: "fixes",
    docs: "docs",
    doc: "docs",
    style: "style",
    format: "style",
    refactor: "refactor",
    optimize: "refactor",
    perf: "refactor",
    test: "tests",
    tests: "tests",
    chore: "maintenance",
    build: "maintenance",
    ci: "maintenance"
};

/** El apartado de un commit por su tipo, también con ámbito: feat(multi-chat): ... */
export function sectionOf(subject) {
    const type = subject.match(/^([A-Za-z]+)(\([^)]*\))?!?:/)?.[1].toLowerCase();

    return SECTION_OF[type] ?? "other";
}

/** Lo que no cambia la aplicación: con [skip ci] no sale en el changelog. */
const INTERNAL = new Set(["docs", "style", "tests", "maintenance"]);
const SKIP_CI = /\s*\[skip ci\]/gi;

/**
 * Los commits de la salida de `git log -z --pretty=format:%s%n%b`. Los [skip ci] no suben la versión, pero lo que cambia la
 * aplicación sale en la siguiente.
 */
export function parseCommits(log) {
    return log
        .split("\0")
        .filter(message => message.trim())
        .filter(message => {
            const [subject] = message.split(/\r?\n/);

            return subject.search(SKIP_CI) === -1 || !INTERNAL.has(sectionOf(subject));
        })
        .map(message => {
            const [subject, ...body] = message.replace(SKIP_CI, "").split(/\r?\n/);
            const translations = {};

            for (const line of body) {
                const [, language, text] = line.match(/^Changelog-([a-z-]+):\s*(\S.*)$/i) ?? [];
                if (language) translations[language.toLowerCase()] = text.trim();
            }

            return { subject: subject.trim(), translations };
        });
}

const textOf = ({ subject, translations }, language) =>
    language === SOURCE ? subject : (translations[language.toLowerCase()] ?? subject);

/** El resumen y la lista de los cambios en un idioma. */
export function describe(commits, language) {
    const texts = TEXTS[language];
    const sections = Object.keys(ICONS)
        .map(id => ({ id, commits: commits.filter(({ subject }) => sectionOf(subject) === id) }))
        .filter(section => section.commits.length > 0);

    const count = `${commits.length} ${commits.length === 1 ? texts.change : texts.changes}`;
    const kinds = sections.flatMap(({ id }) => texts.kinds[id] ?? []);

    return {
        summary: kinds.length > 0 ? `${count}: ${kinds.join(", ")}` : count,
        details: [
            texts.included,
            ...sections.map(section =>
                [
                    `${ICONS[section.id]} ${texts.sections[section.id]}:`,
                    ...section.commits.map(commit => `- ${textOf(commit, language)}`)
                ].join("\n")
            )
        ].join("\n\n")
    };
}

/** La versión para el changelog. `description` va siempre en español: es lo único que leen las aplicaciones antiguas. */
export function createEntry({ commits, version, type, date }) {
    const describeIn = language => {
        const { summary, details } = describe(commits, language);

        return `# ${VERSION_TITLES[type]}: ${TEXTS[language].version} ${version}\n${summary}\n\n${details}`;
    };

    return {
        version,
        type,
        description: describeIn(SOURCE),
        date,
        translations: Object.fromEntries(
            LANGUAGES.filter(language => language !== SOURCE).map(language => [language, describeIn(language)])
        )
    };
}

/** 1.9.3 -> 1.9 */
export const seriesOf = version => version.replace(/^v/, "").split(".").slice(0, 2).join(".");

const summaryOf = (name, entries) => ({ name, versions: entries.length, latest: entries[0].version, date: entries[0].date });

const readJson = file => JSON.parse(readFileSync(file, "utf8"));
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

/** Reparte el CHANGELOG.json de antes en la carpeta `changelog` y lo borra. */
export function splitLegacy(root = ".") {
    const legacy = join(root, "CHANGELOG.json");
    if (!existsSync(legacy)) return false;

    const directory = join(root, "changelog");
    if (existsSync(join(directory, "index.json"))) throw new Error("Hay un CHANGELOG.json y una carpeta changelog: sobra uno.");

    const groups = new Map();

    for (const entry of readJson(legacy)) {
        const name = seriesOf(entry.version);
        groups.set(name, [...(groups.get(name) ?? []), entry]);
    }

    mkdirSync(directory, { recursive: true });
    for (const [name, entries] of groups) writeJson(join(directory, `${name}.json`), entries);
    writeJson(join(directory, "index.json"), { series: [...groups].map(([name, entries]) => summaryOf(name, entries)) });
    rmSync(legacy);

    return true;
}

/** Añade una versión: solo cambian el archivo de su serie y el índice. */
export function addEntry(entry, root = ".") {
    splitLegacy(root);

    const directory = join(root, "changelog");
    const indexFile = join(directory, "index.json");
    const name = seriesOf(entry.version);
    const seriesFile = join(directory, `${name}.json`);
    const index = existsSync(indexFile) ? readJson(indexFile) : { series: [] };
    const entries = [entry, ...(existsSync(seriesFile) ? readJson(seriesFile) : [])];

    mkdirSync(directory, { recursive: true });
    writeJson(seriesFile, entries);
    writeJson(indexFile, { series: [summaryOf(name, entries), ...index.series.filter(series => series.name !== name)] });
}

/** El texto de la release de GitHub: en inglés, y en español en un desplegable. Sin el título, que ya es el de la release. */
export function releaseNotes(commits) {
    const body = language => describe(commits, language).details.split("\n\n").slice(1).join("\n\n");

    return `${body("en")}\n\n<details>\n<summary>Español</summary>\n\n${body(SOURCE)}\n\n</details>`;
}

function commitExists(commit) {
    try {
        execFileSync("git", ["cat-file", "-e", `${commit}^{commit}`], { stdio: "ignore" });

        return true;
    } catch {
        return false;
    }
}

function main() {
    const { values } = parseArgs({
        options: {
            from: { type: "string" },
            to: { type: "string" },
            version: { type: "string" },
            type: { type: "string" },
            split: { type: "boolean" }
        }
    });

    if (values.split) {
        console.log(splitLegacy() ? "✅ CHANGELOG.json repartido en changelog/" : "ℹ️ No hay CHANGELOG.json");
        return;
    }

    const { from, to, version, type } = values;

    if (!from || !to || !version || !(type in VERSION_TITLES)) {
        throw new Error("Uso: changelog.mjs --from <commit> --to <commit> --version <versión> --type <major|minor|patch>");
    }

    // Al reescribir el historial o en una rama nueva, el commit anterior no está: solo se mira el último
    const range = commitExists(from) ? [`${from}..${to}`] : ["-1", to];
    const log = execFileSync("git", ["log", "-z", "--pretty=format:%s%n%b", ...range], { encoding: "utf8" });
    const commits = parseCommits(log);

    for (const { subject, translations } of commits) {
        for (const language of LANGUAGES) {
            if (language !== SOURCE && !translations[language]) {
                console.log(`::warning::Falta la línea Changelog-${language} en «${subject}»: se queda en español.`);
            }
        }
    }

    const date = new Date().toISOString().slice(0, 10);

    addEntry(createEntry({ commits, version, type, date }));

    const { summary, details } = describe(commits, SOURCE);

    console.log(`${summary}\n\n${details}`);

    if (process.env.GITHUB_OUTPUT) {
        // El delimitador no puede estar en los mensajes de los commits
        const end = `FIN_${crypto.randomUUID()}`;

        appendFileSync(
            process.env.GITHUB_OUTPUT,
            `short_summary<<${end}\n${summary}\n${end}\ndetailed_changes<<${end}\n${details}\n${end}\nrelease_notes<<${end}\n${releaseNotes(commits)}\n${end}\n`
        );
    }
}

// pnpm enlaza los paquetes: la ruta real es la del módulo
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main();
