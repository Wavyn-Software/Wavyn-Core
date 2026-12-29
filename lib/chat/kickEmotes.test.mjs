import assert from "node:assert/strict";
import { test } from "node:test";

import { toKickMessage } from "./kickEmotes.ts";

const emotes = new Map([
    ["KEKW", "37226"],
    ["xqcLK", "1153261"]
]);

test("los emotes de Kick van con su código", () => {
    assert.equal(toKickMessage("KEKW", emotes), "[emote:37226:KEKW]");
    assert.equal(
        toKickMessage("hola  KEKW xqcLK KEKW ", emotes),
        "hola  [emote:37226:KEKW] [emote:1153261:xqcLK] [emote:37226:KEKW] "
    );
});

test("lo demás se queda como está", () => {
    assert.equal(toKickMessage("kekw KEKW! KEKWs toString", emotes), "kekw KEKW! KEKWs toString");
    assert.equal(toKickMessage("[emote:37226:KEKW]", emotes), "[emote:37226:KEKW]");
    assert.equal(toKickMessage("KEKW", new Map()), "KEKW");
});
