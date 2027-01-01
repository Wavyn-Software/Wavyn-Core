// Las fechas y las horas que se escriben (lib/dateTime.ts). Ejecutar con: pnpm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { daysIn, parseClock, parseDate, splitIsoDate, writeDate } from "./dateTime.ts";

test("una fecha se escribe en el orden de cada idioma", () => {
    for (const text of ["31/12/2027", "31-12-27", "31.12.2027", " 2027-12-31 "])
        assert.equal(parseDate(text, "dmy"), "2027-12-31");
    assert.equal(parseDate("12/31/2027", "mdy"), "2027-12-31");
    assert.equal(parseDate("1/2/2027", "dmy"), "2027-02-01");
    assert.equal(writeDate("2027-02-01", "dmy"), "01/02/2027");
    assert.equal(writeDate("2027-02-01", "mdy"), "02/01/2027");
    assert.equal(writeDate("", "dmy"), "");
});

test("un día que no existe no es una fecha", () => {
    for (const text of ["31/02/2027", "29/02/2027", "0/1/2027", "1/13/2027", "hola", "", "1/2"]) {
        assert.equal(parseDate(text, "dmy"), null, text);
    }
    assert.equal(parseDate("29/02/2028", "dmy"), "2028-02-29");
    assert.deepEqual(splitIsoDate("2028-02-29"), [2028, 2, 29]);
    assert.equal(daysIn(2027, 2), 28);
});

test("una hora, de 24 o de 12 horas", () => {
    const times = {
        "18:30": "18:30",
        1830: "18:30",
        18: "18:00",
        "8:05": "08:05",
        "6:30 pm": "18:30",
        "12 am": "00:00",
        "12:15pm": "12:15"
    };

    for (const [text, time] of Object.entries(times)) assert.equal(parseClock(text), time, text);
    for (const text of ["24:00", "12:60", "13 pm", "0 am", "x", ""]) assert.equal(parseClock(text), null, text);
});
