// scripts/check-locales.mjs
//
// Compara los textos de cada idioma con los del español. Falla si hay claves que no existen o si cambian los {datos}; las
// que faltan solo se avisan, porque se muestran en español. Las claves de cada app llevan su prefijo, para que no se pisen.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LOCALES = join(import.meta.dirname, "../i18n/locales");
const SOURCE = "es";

/** El principio de las claves de cada archivo; core.json no puede usar los de las apps. */
const PREFIXES = { "wavyn-app.json": "app.", "wavyn-moderation.json": "moderation.", "wavyn-droid.json": "droid." };

const read = (locale, file) => JSON.parse(readFileSync(join(LOCALES, locale, file), "utf8"));
const params = text => [...new Set(text.match(/\{\w+\}/g))].sort().join(" ");
// Cada idioma tiene sus plurales: `x_few` vale si existe `x_other`
const sourceKey = (key, source) => (key in source ? key : key.replace(/_(zero|one|two|few|many)$/, "_other"));

let errors = 0;
let missing = 0;

const fail = message => {
    errors++;
    console.error(`❌ ${message}`);
};

const files = readdirSync(join(LOCALES, SOURCE));

for (const file of files) {
    if (file !== "core.json" && !PREFIXES[file]) fail(`${file} no tiene prefijo en PREFIXES`);

    for (const key of Object.keys(read(SOURCE, file))) {
        const valid = PREFIXES[file]
            ? key.startsWith(PREFIXES[file])
            : !Object.values(PREFIXES).some(prefix => key.startsWith(prefix));

        if (!valid) fail(`${SOURCE}/${file}: «${key}» no lleva el prefijo de su archivo`);
    }
}

for (const locale of readdirSync(LOCALES).filter(name => name !== SOURCE)) {
    for (const file of readdirSync(join(LOCALES, locale))) {
        if (!files.includes(file)) fail(`${locale}/${file} no existe en ${SOURCE}`);
    }

    for (const file of files) {
        const source = read(SOURCE, file);
        const target = existsSync(join(LOCALES, locale, file)) ? read(locale, file) : {};

        for (const [key, text] of Object.entries(target)) {
            const original = source[sourceKey(key, source)];

            if (original === undefined) fail(`${locale}/${file}: «${key}» no existe en ${SOURCE}`);
            else if (!text.trim()) fail(`${locale}/${file}: «${key}» está vacío`);
            else if (params(text) !== params(original)) {
                fail(
                    `${locale}/${file}: «${key}» usa ${params(text) || "ningún dato"} y en ${SOURCE}, ${params(original) || "ninguno"}`
                );
            }
        }

        for (const key of Object.keys(source)) {
            if (key in target) continue;

            missing++;
            console.warn(`⚠️  ${locale}/${file}: falta «${key}»`);
        }
    }
}

console.log(`${errors} errores, ${missing} textos sin traducir`);

process.exitCode = errors ? 1 : 0;
