// lib/dateTime.ts

/** El orden del día, el mes y el año al escribir una fecha: «dmy» (31/12/2027) o «mdy» (12/31/2027). */
export type DateOrder = "dmy" | "mdy";

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** «2027-12-31». El mes, de 1 a 12. */
export const toIsoDate = (year: number, month: number, day: number) => `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

/** El año, el mes (de 1 a 12) y el día de «2027-12-31», si existe ese día. */
export function splitIsoDate(value: string): [number, number, number] | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) return null;

    const [year, month, day] = match.slice(1).map(Number);

    return year > 0 && month >= 1 && month <= 12 && day >= 1 && day <= daysIn(year, month) ? [year, month, day] : null;
}

/** Los días de un mes (de 1 a 12). */
export const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Lo escrito como «2027-12-31»: «31/12/2027», «31-12-27», o ya así. Null si no es una fecha. */
export function parseDate(text: string, order: DateOrder): string | null {
    const value = text.trim();

    if (splitIsoDate(value)) return value;

    const match = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2}|\d{4})$/.exec(value);

    if (!match) return null;

    const [first, second, year] = match.slice(1).map(Number);
    const [day, month] = order === "dmy" ? [first, second] : [second, first];
    const iso = toIsoDate(match[3].length === 2 ? 2000 + year : year, month, day);

    return splitIsoDate(iso) && iso;
}

/** «2027-12-31» como se escribe: «31/12/2027». Lo que no es una fecha, vacío. */
export function writeDate(value: string, order: DateOrder): string {
    const date = splitIsoDate(value);

    if (!date) return "";

    const [year, month, day] = date;

    return `${order === "dmy" ? `${pad(day)}/${pad(month)}` : `${pad(month)}/${pad(day)}`}/${pad(year, 4)}`;
}

/** Lo escrito como «18:30»: «18:30», «1830», «18», «6:30 pm». Null si no es una hora. */
export function parseClock(text: string): string | null {
    const match = /^(\d{1,2})(?:[:.h ]?(\d{2}))?\s*(?:([ap])\.?\s?m\.?)?$/i.exec(text.trim());

    if (!match) return null;

    const half = match[3]?.toLowerCase();
    const minutes = Number(match[2] ?? 0);
    let hours = Number(match[1]);

    if (minutes > 59 || hours > 23 || (half && (hours < 1 || hours > 12))) return null;
    if (half) hours = (hours % 12) + (half === "p" ? 12 : 0);

    return `${pad(hours)}:${pad(minutes)}`;
}
