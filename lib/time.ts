// lib/time.ts

const UNITS: Record<string, number> = { s: 1, m: 60, min: 60, h: 3600, d: 86_400, w: 604_800, mo: 2_592_000 };

const FORMAT = [
    { unit: "d", label: "d", seconds: 86_400 },
    { unit: "h", label: "h", seconds: 3600 },
    { unit: "m", label: "min", seconds: 60 },
    { unit: "s", label: "s", seconds: 1 }
];

/** «30» (en la unidad indicada), «30s», «10m30s», «1h 30m», «1d», «1w», «3mo»: en segundos; `null` si no es un tiempo. */
export function parseDuration(text: string, unit = 1): number | null {
    const clean = text.toLowerCase().replace(/\s+/g, "");

    if (/^\d+$/.test(clean)) return Number(clean) * unit;
    if (!/^(\d+(mo|min|[smhdw]))+$/.test(clean)) return null;

    let seconds = 0;
    for (const [, amount, name] of clean.matchAll(/(\d+)(mo|min|[smhdw])/g)) seconds += Number(amount) * UNITS[name];

    return seconds;
}

const split = (seconds: number) =>
    FORMAT.map((item, index) => ({
        ...item,
        amount: Math.floor((index === 0 ? seconds : seconds % FORMAT[index - 1].seconds) / item.seconds)
    })).filter(item => item.amount > 0);

/** «10m30s»: como se escribe en un campo o en una dirección. */
export const writeTime = (seconds: number) =>
    split(seconds)
        .map(({ amount, unit }) => `${amount}${unit}`)
        .join("") || "0s";

/** «10 min 30 s». */
export const showTime = (seconds: number) =>
    split(seconds)
        .map(({ amount, label }) => `${amount} ${label}`)
        .join(" ") || "0 s";
