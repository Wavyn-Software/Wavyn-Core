import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { clipBox, isTutorialSeen, markTutorialSeen, placeCard } from "./tutorial.ts";

const viewport = { width: 1200, height: 800 };
const card = { width: 380, height: 200 };
const box = (left, top, width, height) => ({ left, top, width, height });

beforeEach(() => {
    const data = new Map();

    globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
});

test("cada tutorial se muestra una vez", () => {
    assert.equal(isTutorialSeen("a"), false);
    markTutorialSeen("a");
    markTutorialSeen("a");
    markTutorialSeen("b");
    assert.equal(isTutorialSeen("a"), true);
    assert.equal(isTutorialSeen("c"), false);
    assert.equal(localStorage.getItem("wavyn.tutorials"), '["a","b"]');
});

test("con lo guardado dañado o sin almacenamiento no falla", () => {
    localStorage.setItem("wavyn.tutorials", "{");
    assert.equal(isTutorialSeen("a"), false);

    globalThis.localStorage = {
        getItem: () => {
            throw new Error("bloqueado");
        }
    };
    assert.equal(isTutorialSeen("a"), false);
    assert.doesNotThrow(() => markTutorialSeen("a"));
});

test("la tarjeta va centrada, debajo, encima o al lado, según quepa", () => {
    assert.deepEqual(placeCard(null, card, viewport), { left: 410, top: 300 });
    assert.deepEqual(placeCard(box(500, 100, 100, 40), card, viewport), { left: 360, top: 154 });
    assert.deepEqual(placeCard(box(500, 700, 100, 40), card, viewport), { left: 360, top: 486 });
    assert.deepEqual(placeCard(box(100, 10, 300, 780), card, viewport), { left: 414, top: 300 });
    assert.deepEqual(placeCard(box(800, 10, 390, 780), card, viewport), { left: 406, top: 300 });
});

test("la tarjeta nunca se sale de la ventana", () => {
    const targets = [box(0, 0, 1200, 800), box(1150, 0, 50, 20), box(0, 780, 20, 20), box(-50, -50, 10, 10)];

    for (const target of targets) {
        const { left, top } = placeCard(target, card, viewport);

        assert.ok(left >= 12 && left + card.width <= 1188 && top >= 12 && top + card.height <= 788, JSON.stringify(target));
    }
});

test("se señala solo lo que se ve del elemento", () => {
    assert.deepEqual(clipBox(box(100, 100, 50, 20), viewport), box(94, 94, 62, 32));
    assert.deepEqual(clipBox(box(100, 500, 50, 2000), viewport), box(94, 494, 62, 304));
});
