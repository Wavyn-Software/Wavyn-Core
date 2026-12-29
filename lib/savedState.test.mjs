// lib/savedState.test.mjs

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { isFlags, isOneOf, readSaved, writeSaved } from "./savedState.ts";

const isChats = isFlags(["twitch", "kick"]);
const both = { twitch: true, kick: true };

beforeEach(() => {
    const items = new Map();

    globalThis.localStorage = { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
});

test("se recupera lo guardado", () => {
    writeSaved("chats", { twitch: true, kick: false });

    assert.deepEqual(readSaved("chats", both, isChats), { twitch: true, kick: false });
});

test("sin nada guardado, o con algo que no vale, se empieza por lo inicial", () => {
    assert.equal(readSaved("chats", both, isChats), both);

    writeSaved("chats", { twitch: "no" });
    assert.equal(readSaved("chats", both, isChats), both);

    localStorage.setItem("chats", "{roto");
    assert.equal(readSaved("chats", both, isChats), both);
});

test("solo vale uno de los valores conocidos", () => {
    writeSaved("orden", "otro");
    assert.equal(readSaved("orden", "name", isOneOf(["name", "updated"])), "name");

    writeSaved("orden", "updated");
    assert.equal(readSaved("orden", "name", isOneOf(["name", "updated"])), "updated");
});

test("sin almacenamiento no falla", () => {
    delete globalThis.localStorage;

    writeSaved("chats", both);
    assert.equal(readSaved("chats", both, isChats), both);
});
