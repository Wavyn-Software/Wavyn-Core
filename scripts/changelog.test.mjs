import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { addEntry, createEntry, LANGUAGES, parseCommits, releaseNotes, sectionOf, splitLegacy } from "./changelog.mjs";

const LOG = [
    "feat(chat): emotes nuevos\nMás detalles.\n\nChangelog-en: feat(chat): new emotes\nCo-Authored-By: Alguien <a@b.c>\n",
    "fix: un arreglo\n"
].join("\0");

test("los idiomas son los de las traducciones", () => {
    const locales = readdirSync(join(import.meta.dirname, "../i18n/locales"));

    assert.deepEqual([...LANGUAGES].sort(), locales.sort());
});

test("el tipo de un commit, con ámbito o sin él", () => {
    assert.equal(sectionOf("feat(multi-chat): algo"), "features");
    assert.equal(sectionOf("fix!: algo"), "fixes");
    assert.equal(sectionOf("algo sin tipo"), "other");
});

test("los [skip ci]: lo que cambia la aplicación, sin la marca; la documentación, no", () => {
    const log = ["feat: algo [skip ci]\nChangelog-en: feat: something\n", "docs: un texto [skip ci]\n", "docs: otro\n"].join("\0");

    assert.deepEqual(parseCommits(log), [
        { subject: "feat: algo", translations: { en: "feat: something" } },
        { subject: "docs: otro", translations: {} }
    ]);
});

test("cada idioma con su texto; sin traducir, en español", () => {
    const entry = createEntry({ commits: parseCommits(LOG), version: "1.2.0", type: "minor", date: "2026-12-28" });

    assert.equal(
        entry.description,
        "# ✨ MINOR: versión 1.2.0\n2 cambios: novedades, correcciones\n\nCambios de esta versión:\n\n" +
            "✨ Novedades:\n- feat(chat): emotes nuevos\n\n🐛 Correcciones:\n- fix: un arreglo"
    );
    assert.equal(
        entry.translations.en,
        "# ✨ MINOR: version 1.2.0\n2 changes: new features, fixes\n\nChanges in this version:\n\n" +
            "✨ New features:\n- feat(chat): new emotes\n\n🐛 Fixes:\n- fix: un arreglo"
    );
});

test("un archivo por serie, también desde el CHANGELOG.json de antes", () => {
    const root = mkdtempSync(join(tmpdir(), "changelog-"));
    const read = file => JSON.parse(readFileSync(join(root, "changelog", file), "utf8"));
    const entry = (version, date = "2026-12-30") => ({ version, type: "patch", description: version, date });

    try {
        const old = [entry("1.10.0"), entry("1.9.1"), entry("1.9.0")];
        writeFileSync(join(root, "CHANGELOG.json"), JSON.stringify(old));

        addEntry(entry("1.10.1", "2026-12-31"), root);

        assert.equal(existsSync(join(root, "CHANGELOG.json")), false);
        assert.deepEqual(read("1.10.json"), [entry("1.10.1", "2026-12-31"), old[0]]);
        assert.deepEqual(read("1.9.json"), old.slice(1));

        addEntry(entry("2.0.0", "2027-01-01"), root);

        assert.deepEqual(read("index.json"), {
            series: [
                { name: "2.0", versions: 1, latest: "2.0.0", date: "2027-01-01" },
                { name: "1.10", versions: 2, latest: "1.10.1", date: "2026-12-31" },
                { name: "1.9", versions: 2, latest: "1.9.1", date: "2026-12-30" }
            ]
        });
        assert.equal(splitLegacy(root), false);
    } finally {
        rmSync(root, { recursive: true });
    }
});

test("la release, en inglés y en español", () => {
    assert.equal(
        releaseNotes(parseCommits(LOG)),
        "✨ New features:\n- feat(chat): new emotes\n\n🐛 Fixes:\n- fix: un arreglo\n\n" +
            "<details>\n<summary>Español</summary>\n\n" +
            "✨ Novedades:\n- feat(chat): emotes nuevos\n\n🐛 Correcciones:\n- fix: un arreglo\n\n</details>"
    );
});
