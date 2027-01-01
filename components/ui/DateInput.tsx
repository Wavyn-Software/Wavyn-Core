// components/ui/DateInput.tsx

import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, type LucideIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { formatDate } from "../../i18n";
import useTranslation from "../../i18n/useTranslation";
import { type DateOrder, daysIn, parseDate, splitIsoDate, toIsoDate, writeDate } from "../../lib/dateTime";
import PickerInput from "./PickerInput";

interface Props {
    /** «2027-12-31»; vacío, sin fecha. */
    value: string;
    onChange: (value: string) => void;
    label?: string;
    disabled?: boolean;
}

const isoOf = (date: Date) => toIsoDate(date.getFullYear(), date.getMonth() + 1, date.getDate());

/** Ese día más unos cuantos. */
function moveDays(iso: string, days: number) {
    const [year, month, day] = splitIsoDate(iso) ?? [1970, 1, 1];

    return isoOf(new Date(year, month - 1, day + days));
}

/** El mismo día de otro mes, o el último si no lo tiene. */
function moveMonths(iso: string, months: number) {
    const [year, month, day] = splitIsoDate(iso) ?? [1970, 1, 1];
    const first = new Date(year, month - 1 + months, 1);

    return toIsoDate(first.getFullYear(), first.getMonth() + 1, Math.min(day, daysIn(first.getFullYear(), first.getMonth() + 1)));
}

interface CalendarProps {
    value: string;
    /** El primer día de la semana: 1, el lunes; 0, el domingo. */
    firstDay: 0 | 1;
    onPick: (value: string) => void;
}

/** Un mes, para elegir un día. Con las flechas se cambia de día; con RePág y AvPág, de mes (con Mayús, de año). */
function Calendar({ value, firstDay, onPick }: Readonly<CalendarProps>) {
    const { t } = useTranslation();

    const today = isoOf(new Date());
    /** El día al que se llega con el teclado: su mes es el que se ve. */
    const [current, setCurrent] = useState(splitIsoDate(value) ? value : today);
    const focusNext = useRef(false);
    const gridRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!focusNext.current) return;

        focusNext.current = false;
        gridRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
    }, [current]);

    const [year, month] = splitIsoDate(current) ?? [1970, 1, 1];
    const first = new Date(year, month - 1, 1);
    const start = moveDays(isoOf(first), -((first.getDay() - firstDay + 7) % 7));
    // Siempre seis semanas: el panel no cambia de alto al pasar de mes
    const days = Array.from({ length: 42 }, (_, index) => moveDays(start, index));

    const dateOf = (iso: string) => {
        const [y, m, d] = splitIsoDate(iso) ?? [1970, 1, 1];

        return new Date(y, m - 1, d);
    };

    function handleKeyDown(event: KeyboardEvent) {
        const weekday = (dateOf(current).getDay() - firstDay + 7) % 7;
        const moves: Record<string, () => string> = {
            ArrowLeft: () => moveDays(current, -1),
            ArrowRight: () => moveDays(current, 1),
            ArrowUp: () => moveDays(current, -7),
            ArrowDown: () => moveDays(current, 7),
            Home: () => moveDays(current, -weekday),
            End: () => moveDays(current, 6 - weekday),
            PageUp: () => moveMonths(current, event.shiftKey ? -12 : -1),
            PageDown: () => moveMonths(current, event.shiftKey ? 12 : 1)
        };
        const move = moves[event.key];

        if (!move) return;

        event.preventDefault();
        event.stopPropagation();
        focusNext.current = true;
        setCurrent(move());
    }

    const arrow = (Icon: LucideIcon, text: string, months: number) => (
        <button
            type="button"
            title={text}
            aria-label={text}
            onClick={() => setCurrent(moveMonths(current, months))}
        >
            <Icon size={15} />
        </button>
    );

    return (
        <div className="calendar">
            <div className="calendar__header">
                {arrow(ChevronsLeft, t("calendar.previousYear"), -12)}
                {arrow(ChevronLeft, t("calendar.previousMonth"), -1)}
                <strong aria-live="polite">{formatDate(first, { month: "long", year: "numeric" })}</strong>
                {arrow(ChevronRight, t("calendar.nextMonth"), 1)}
                {arrow(ChevronsRight, t("calendar.nextYear"), 12)}
            </div>

            <div
                className="calendar__week"
                aria-hidden="true"
            >
                {days.slice(0, 7).map(day => (
                    <span key={day}>{formatDate(dateOf(day), { weekday: "short" })}</span>
                ))}
            </div>

            <div
                ref={gridRef}
                className="calendar__days"
                role="group"
                onKeyDown={handleKeyDown}
            >
                {days.map(day => (
                    <button
                        key={day}
                        type="button"
                        className={[
                            "calendar__day",
                            splitIsoDate(day)?.[1] !== month && "calendar__day--other",
                            day === today && "calendar__day--today",
                            day === value && "calendar__day--selected"
                        ]
                            .filter(Boolean)
                            .join(" ")}
                        tabIndex={day === current ? 0 : -1}
                        aria-pressed={day === value}
                        aria-current={day === today ? "date" : undefined}
                        aria-label={formatDate(dateOf(day), { dateStyle: "full" })}
                        onClick={() => onPick(day)}
                    >
                        {Number(day.slice(8))}
                    </button>
                ))}
            </div>

            <div className="picker-panel__footer">
                <button
                    type="button"
                    disabled={!value}
                    onClick={() => onPick("")}
                >
                    {t("common.clear")}
                </button>

                <button
                    type="button"
                    onClick={() => onPick(today)}
                >
                    {t("calendar.today")}
                </button>
            </div>
        </div>
    );
}

/** Una fecha, escrita o elegida en un calendario con el diseño de Wavyn. */
export default function DateInput({ value, onChange, label, disabled }: Readonly<Props>) {
    const { t, locale } = useTranslation();

    const order: DateOrder = locale === "en" ? "mdy" : "dmy";
    const example = writeDate(`${new Date().getFullYear()}-12-31`, order);

    return (
        <PickerInput
            value={value}
            write={text => writeDate(text, order)}
            read={text => parseDate(text, order)}
            onChange={onChange}
            icon={CalendarDays}
            label={label}
            openLabel={t("calendar.open")}
            placeholder={t(order === "dmy" ? "calendar.placeholder" : "calendar.placeholderMonthFirst")}
            invalidText={t("calendar.invalid", { example })}
            disabled={disabled}
        >
            {close => (
                <Calendar
                    value={value}
                    firstDay={locale === "en" ? 0 : 1}
                    onPick={day => {
                        if (day !== value) onChange(day);
                        close();
                    }}
                />
            )}
        </PickerInput>
    );
}
