// i18n/index.test.mjs

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { DEFAULT_LOCALE, formatDate, formatNumber, getLocale, resolveLocale, setLocale, subscribeLocale, t } from "./index.ts";

afterEach(() => setLocale(DEFAULT_LOCALE));

test("empieza en español y cambia al momento", () => {
    assert.equal(getLocale(), "es");
    assert.equal(t("common.cancel"), "Cancelar");

    setLocale("en");

    assert.equal(t("common.cancel"), "Cancel");
});

test("los plurales, con los números en el formato del idioma", () => {
    assert.equal(t("changelog.changes", { count: 1 }), "1 cambio");
    assert.equal(t("changelog.changes", { count: 0 }), "0 cambios");
    assert.equal(t("changelog.changes", { count: 12345 }), "12.345 cambios");

    setLocale("en");

    assert.equal(t("changelog.changes", { count: 1 }), "1 change");
    assert.equal(t("changelog.changes", { count: 12345 }), "12,345 changes");
});

test("los datos se ponen tal cual, y los que faltan se ven", () => {
    assert.equal(t("api.failed", { status: "$& {status}" }), "La petición ha fallado (HTTP $& {status}).");
    assert.equal(t("api.failed"), "La petición ha fallado (HTTP {status}).");
});

test("los textos de cada app", () => {
    assert.equal(t("app.error.reload"), "Recargar la página");
    assert.equal(t("moderation.profilePage.profile"), "Perfil");
    assert.equal(t("droid.settings.title"), "Ajustes");
});

test("una clave que no existe se muestra", () => {
    assert.equal(t("no.existe"), "no.existe");
});

test("avisa de los cambios de idioma, y solo de los cambios", () => {
    let calls = 0;
    const unsubscribe = subscribeLocale(() => calls++);

    setLocale("en");
    setLocale("en");
    assert.equal(calls, 1);

    unsubscribe();
    setLocale("es");
    assert.equal(calls, 1);
});

test("resolveLocale: el primero disponible, o el español", () => {
    assert.equal(resolveLocale("en-GB"), "en");
    assert.equal(resolveLocale(["fr-FR", "en_US", "es"]), "en");
    assert.equal(resolveLocale(["fr"]), "es");
    assert.equal(resolveLocale("constructor"), "es");
    assert.equal(resolveLocale(null), "es");
});

test("fechas y números", () => {
    const date = new Date(2026, 11, 28, 15, 5);
    const options = { day: "2-digit", month: "2-digit", year: "numeric" };

    assert.equal(formatDate(date, options), "28/12/2026");
    assert.equal(formatNumber(1234567.5), "1.234.567,5");

    setLocale("en");

    assert.equal(formatDate(date, options), "12/28/2026");
    assert.equal(formatNumber(1234567.5), "1,234,567.5");
});
