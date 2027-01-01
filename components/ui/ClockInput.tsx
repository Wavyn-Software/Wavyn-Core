// components/ui/ClockInput.tsx

import { Clock } from "lucide-react";
import { type KeyboardEvent, useLayoutEffect, useRef } from "react";

import useTranslation from "../../i18n/useTranslation";
import { parseClock } from "../../lib/dateTime";
import PickerInput from "./PickerInput";

interface Props {
    /** «18:30»; vacío, sin hora. */
    value: string;
    onChange: (value: string) => void;
    label?: string;
    disabled?: boolean;
}

const numbers = (length: number) => Array.from({ length }, (_, index) => String(index).padStart(2, "0"));
const HOURS = numbers(24);
const MINUTES = numbers(60);

interface ColumnProps {
    label: string;
    options: readonly string[];
    value: string | undefined;
    onPick: (value: string) => void;
}

function Column({ label, options, value, onPick }: Readonly<ColumnProps>) {
    const listRef = useRef<HTMLDivElement>(null);

    // La elegida, en el centro al abrirlo
    useLayoutEffect(() => {
        const list = listRef.current;
        const selected = list?.querySelector<HTMLElement>("[tabindex='0']");

        if (list && selected) list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
    }, []);

    return (
        <div className="clock-panel__column">
            <span aria-hidden="true">{label}</span>

            <div
                ref={listRef}
                role="listbox"
                aria-label={label}
            >
                {options.map((option, index) => (
                    <button
                        key={option}
                        type="button"
                        role="option"
                        aria-selected={option === value}
                        tabIndex={option === value || (!value && index === 0) ? 0 : -1}
                        onClick={() => onPick(option)}
                    >
                        {option}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** Las flechas recorren la columna y cambian de una a otra. */
function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const lists = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=listbox]")];
    const list = lists.findIndex(element => element.contains(document.activeElement));

    if (list === -1) return;

    const options = [...lists[list].querySelectorAll<HTMLElement>("[role=option]")];
    const index = options.indexOf(document.activeElement as HTMLElement);
    const next = ({ ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 } as Record<string, number>)[
        event.key
    ];

    if (next !== undefined) options[(next + options.length) % options.length]?.focus();
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        lists[event.key === "ArrowLeft" ? 0 : 1]?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
    } else return;

    event.preventDefault();
    event.stopPropagation();
}

/** Una hora del día, escrita o elegida en un panel con el diseño de Wavyn. */
export default function ClockInput({ value, onChange, label, disabled }: Readonly<Props>) {
    const { t } = useTranslation();

    const [hours, minutes] = parseClock(value)?.split(":") ?? [];

    return (
        <PickerInput
            value={value}
            write={text => parseClock(text) ?? ""}
            read={parseClock}
            onChange={onChange}
            icon={Clock}
            label={label}
            openLabel={t("clock.open")}
            placeholder="18:30"
            invalidText={t("clock.invalid")}
            disabled={disabled}
        >
            {close => {
                function pick(time: string) {
                    if (time !== value) onChange(time);
                }

                return (
                    <div
                        className="clock-panel"
                        onKeyDown={handleKeyDown}
                    >
                        <div className="clock-panel__columns">
                            {/* Después de la hora se eligen los minutos: con ellos se cierra */}
                            <Column
                                label={t("clock.hours")}
                                options={HOURS}
                                value={hours}
                                onPick={hour => pick(`${hour}:${minutes ?? "00"}`)}
                            />

                            <Column
                                label={t("clock.minutes")}
                                options={MINUTES}
                                value={minutes}
                                onPick={minute => {
                                    pick(`${hours ?? "00"}:${minute}`);
                                    close();
                                }}
                            />
                        </div>

                        <div className="picker-panel__footer">
                            <button
                                type="button"
                                disabled={!value}
                                onClick={() => {
                                    pick("");
                                    close();
                                }}
                            >
                                {t("common.clear")}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    const now = new Date();

                                    pick(`${HOURS[now.getHours()]}:${MINUTES[now.getMinutes()]}`);
                                    close();
                                }}
                            >
                                {t("clock.now")}
                            </button>
                        </div>
                    </div>
                );
            }}
        </PickerInput>
    );
}
