import assert from "node:assert/strict";
import { test } from "node:test";

import { parseDuration, showTime, writeTime } from "./time.ts";

test("un tiempo escrito, en segundos", () => {
    assert.equal(parseDuration("90"), 90);
    assert.equal(parseDuration("10", 60), 600);
    assert.equal(parseDuration("10m30s"), 630);
    assert.equal(parseDuration(" 1H 30min "), 5400);
    assert.equal(parseDuration("3mo"), 7_776_000);
    assert.equal(parseDuration("0"), 0);
});

test("lo que no es un tiempo", () => {
    for (const text of ["", "m", "10x", "-5m", "1.5h", "10m30", "5mm"]) assert.equal(parseDuration(text), null, text);
});

test("escrito y leído es el mismo", () => {
    for (const seconds of [1, 60, 630, 3600, 5400, 90_061]) assert.equal(parseDuration(writeTime(seconds)), seconds);

    assert.equal(writeTime(630), "10m30s");
    assert.equal(writeTime(0), "0s");
    assert.equal(showTime(5400), "1 h 30 min");
});
