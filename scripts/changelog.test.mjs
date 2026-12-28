import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { createEntry, LANGUAGES, parseCommits, sectionOf } from "./changelog.mjs";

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
