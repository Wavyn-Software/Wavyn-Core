// scripts/changelog.mjs
//
// Añade una versión al CHANGELOG.json de una aplicación con los commits subidos, en todos los idiomas. Lo usa el workflow
// `auto-version-bump.yml` de cada una:
//
//   node node_modules/@wavyn/core/scripts/changelog.mjs --from <commit> --to <commit> --version 1.2.3 --type minor
//
// En español se usa el asunto de cada commit. En los demás idiomas, su línea `Changelog-<idioma>` (en inglés, Changelog-en),
// que va al final del mensaje, junto a Co-Authored-By. Si falta, se avisa y se deja el asunto en español.

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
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

/** Los commits de la salida de `git log -z --pretty=format:%s%n%b`. */
export function parseCommits(log) {
    return log
        .split("\0")
        .filter(message => message.trim())
        .map(message => {
            const [subject, ...body] = message.split(/\r?\n/);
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

/** La versión para CHANGELOG.json. `description` va siempre en español: es lo único que leen las aplicaciones antiguas. */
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
            type: { type: "string" }
        }
    });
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

    const changelog = existsSync("CHANGELOG.json") ? JSON.parse(readFileSync("CHANGELOG.json", "utf8")) : [];
    const date = new Date().toISOString().slice(0, 10);

    changelog.unshift(createEntry({ commits, version, type, date }));
    writeFileSync("CHANGELOG.json", `${JSON.stringify(changelog, null, 2)}\n`);

    const { summary, details } = describe(commits, SOURCE);

    console.log(`${summary}\n\n${details}`);

    if (process.env.GITHUB_OUTPUT) {
        // El delimitador no puede estar en los mensajes de los commits
        const end = `FIN_${crypto.randomUUID()}`;

        appendFileSync(
            process.env.GITHUB_OUTPUT,
            `short_summary<<${end}\n${summary}\n${end}\ndetailed_changes<<${end}\n${details}\n${end}\n`
        );
    }
}

// pnpm enlaza los paquetes: la ruta real es la del módulo
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main();
