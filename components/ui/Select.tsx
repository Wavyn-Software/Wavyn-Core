// components/ui/Select.tsx

import { type ComponentType, type CSSProperties, type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

import { createPortal } from "react-dom";

import { Check, ChevronDown, Search } from "lucide-react";

import useTranslation from "../../i18n/useTranslation";
import useDropdownPosition from "../../hooks/useDropdownPosition";

export interface SelectOption<T extends string | number = string> {
    value: T;
    label: string;
    tag?: string;
    description?: string;
    /** Icono delante de la etiqueta (p. ej. el tipo de alerta): de lucide, o un dibujo propio (la bandera de un idioma). */
    icon?: ComponentType<{ size?: number; className?: string; style?: CSSProperties }>;
    /** Color del icono (p. ej. el del tipo de evento). */
    iconColor?: string;
}

interface SelectProps<T extends string | number> {
    /** Qué se elige, para los lectores de pantalla. */
    label?: string;
    value: T;
    options: SelectOption<T>[];
    disabled?: boolean;
    /** `sm`: del ancho de su opción más larga, para ponerlo en línea (en una cabecera, junto a un interruptor...). */
    size?: "md" | "sm";
    /** Con un campo para buscar entre las opciones, por su etiqueta y su `tag` (para listas largas). */
    searchable?: boolean;
    onChange(value: NoInfer<T>): void;
}

/** Para buscar sin que importen las mayúsculas ni los acentos. */
function plain(text: string) {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Un desplegable con el diseño de Wavyn. La lista va en `body`: no la corta el contenedor en el que esté. */
export default function Select<T extends string | number = string>({
    label,
    value,
    options,
    disabled = false,
    size = "md",
    searchable = false,
    onChange
}: Readonly<SelectProps<T>>) {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");

    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    const dropdownStyle = useDropdownPosition(open, triggerRef, dropdownRef, {
        // Por si las opciones llevan algo más que su texto
        fitContent: size === "sm"
    });
    const visible = dropdownStyle !== null && dropdownStyle.visibility !== "hidden";

    const selectedOption = options.find(option => option.value === value);

    const shownOptions = useMemo(() => {
        const words = plain(search).split(/\s+/).filter(Boolean);

        return options.filter(option => {
            const text = plain(`${option.label} ${option.tag ?? ""}`);

            return words.every(word => text.includes(word));
        });
    }, [options, search]);

    // Si se deshabilita mientras está abierto, se cierra.
    if (open && disabled) setOpen(false);

    /*
     * Cierra al pulsar fuera tanto del selector como del dropdown que está en document.body, y al perder el foco la
     * ventana (al pulsar en un vídeo embebido, la página no recibe la pulsación).
     */
    useEffect(() => {
        if (!open) {
            return;
        }

        function handlePointerDown(event: PointerEvent) {
            const target = event.target as Node;

            if (containerRef.current?.contains(target) || dropdownRef.current?.contains(target)) {
                return;
            }

            setOpen(false);
        }

        const handleBlur = () => setOpen(false);

        document.addEventListener("pointerdown", handlePointerDown);
        window.addEventListener("blur", handleBlur);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            window.removeEventListener("blur", handleBlur);
        };
    }, [open]);

    // Oculto no puede tener el foco: se espera a que esté colocado para llevarlo a la opción elegida.
    useEffect(() => {
        if (!visible) return;

        const selected = dropdownRef.current?.querySelector<HTMLElement>("[aria-selected=true]");

        if (searchRef.current) {
            selected?.scrollIntoView({ block: "nearest" });
            searchRef.current.focus({ preventScroll: true });
        } else selected?.focus();
    }, [visible]);

    function toggle(next: boolean) {
        setSearch("");
        setOpen(next);
    }

    function close() {
        setOpen(false);
        triggerRef.current?.focus();
    }

    function selectOption(optionValue: T) {
        close();

        if (optionValue !== value) onChange(optionValue);
    }

    /** Flechas, Inicio y Fin recorren las opciones; Escape y Tab cierran. Al buscar, Intro elige la primera. */
    function handleKeyDown(event: KeyboardEvent) {
        const items = [...(dropdownRef.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])];
        const index = items.indexOf(document.activeElement as HTMLElement);
        const searching = event.target === searchRef.current;

        if (searching && event.key === "Enter") items[0]?.click();
        // Inicio y Fin mueven el cursor por lo escrito
        if (searching && (event.key === "Home" || event.key === "End")) return;

        // Al escribir con el foco en una opción, se sigue buscando
        if (!searching && event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey) {
            searchRef.current?.focus();
            return;
        }

        const next = ({ ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[
            event.key
        ];

        if (next !== undefined && next < 0 && searchRef.current) searchRef.current.focus();
        else if (next !== undefined) items[Math.max(0, Math.min(next, items.length - 1))]?.focus();
        else if (event.key === "Escape" || event.key === "Tab") close();
        else if (!searching || event.key !== "Enter") return;

        event.preventDefault();
        event.stopPropagation();
    }

    const dropdown =
        open && dropdownStyle && typeof document !== "undefined"
            ? createPortal(
                  <div
                      ref={dropdownRef}
                      className="form-select-dropdown"
                      style={dropdownStyle}
                      onKeyDown={handleKeyDown}
                  >
                      {searchable && (
                          <div className="form-select-search">
                              <Search size={14} />

                              <input
                                  ref={searchRef}
                                  type="search"
                                  value={search}
                                  placeholder={t("select.search")}
                                  aria-label={t("select.search")}
                                  spellCheck={false}
                                  onChange={event => setSearch(event.target.value)}
                              />
                          </div>
                      )}

                      <div
                          className="form-select-options"
                          role="listbox"
                          aria-label={label}
                      >
                          {shownOptions.map(option => {
                              const selected = option.value === value;

                              return (
                                  <button
                                      key={option.value}
                                      type="button"
                                      role="option"
                                      aria-selected={selected}
                                      tabIndex={-1}
                                      className={`form-select-option ${selected ? "form-select-option--selected" : ""}`}
                                      onClick={() => selectOption(option.value)}
                                  >
                                      <span className="form-select-option-content">
                                          <span className="form-select-option-header">
                                              {option.icon && (
                                                  <option.icon
                                                      size={14}
                                                      className="form-select-option-icon"
                                                      style={option.iconColor ? { color: option.iconColor } : undefined}
                                                  />
                                              )}

                                              <span className="form-select-option-label">{option.label}</span>

                                              {option.tag && <small className="form-select-option-tag">{option.tag}</small>}
                                          </span>

                                          {option.description && (
                                              <span className="form-select-option-description">{option.description}</span>
                                          )}
                                      </span>

                                      {selected && <Check size={14} />}
                                  </button>
                              );
                          })}

                          {shownOptions.length === 0 && <div className="form-select-empty">{t("select.noResults")}</div>}
                      </div>
                  </div>,
                  document.body
              )
            : null;

    return (
        <>
            <div
                ref={containerRef}
                className={`form-select ${size === "sm" ? "form-select--sm" : ""} ${open ? "form-select--open" : ""} ${disabled ? "form-select--disabled" : ""}`}
            >
                <button
                    ref={triggerRef}
                    type="button"
                    className="form-select-trigger"
                    aria-label={label ? `${label}: ${selectedOption?.label ?? ""}` : undefined}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    disabled={disabled}
                    onClick={() => toggle(!open)}
                    onKeyDown={event => {
                        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

                        event.preventDefault();
                        toggle(true);
                    }}
                >
                    {/* El selector pequeño mide lo que su opción más larga, para no cambiar de tamaño al elegir otra. */}
                    {size === "sm" && (
                        <span
                            className="form-select-sizer"
                            aria-hidden="true"
                        >
                            {options.map(option => (
                                <span
                                    key={option.value}
                                    className="form-select-value"
                                >
                                    {option.icon && <option.icon size={14} />}
                                    <span>{option.label}</span>
                                    {option.tag && <small>{option.tag}</small>}
                                </span>
                            ))}
                        </span>
                    )}

                    <span className="form-select-value">
                        {selectedOption?.icon && (
                            <selectedOption.icon
                                size={14}
                                className="form-select-option-icon"
                                style={selectedOption.iconColor ? { color: selectedOption.iconColor } : undefined}
                            />
                        )}

                        <span>{selectedOption?.label ?? t("select.placeholder")}</span>

                        {selectedOption?.tag && <small>{selectedOption.tag}</small>}
                    </span>

                    <ChevronDown
                        size={15}
                        className="form-select-chevron"
                    />
                </button>
            </div>

            {dropdown}
        </>
    );
}
