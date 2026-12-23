// components/Panel/AlignmentButtons.tsx

import {
    AlignCenter,
    AlignHorizontalJustifyCenter,
    AlignHorizontalJustifyEnd,
    AlignHorizontalJustifyStart,
    AlignLeft,
    AlignRight,
    AlignVerticalJustifyCenter,
    AlignVerticalJustifyEnd,
    AlignVerticalJustifyStart,
    type LucideIcon
} from "lucide-react";

import type { HorizontalAlignment } from "../../shared/Alignment";
type VerticalAlignment = "top" | "center" | "bottom";

interface Option<T extends string> {
    value: T;
    label: string;
    icon: LucideIcon;
}

const HORIZONTAL: Option<HorizontalAlignment>[] = [
    { value: "left", label: "Alinear a la izquierda", icon: AlignHorizontalJustifyStart },
    { value: "center", label: "Centrar", icon: AlignHorizontalJustifyCenter },
    { value: "right", label: "Alinear a la derecha", icon: AlignHorizontalJustifyEnd }
];

const TEXT: Option<HorizontalAlignment>[] = [
    { value: "left", label: "Alinear a la izquierda", icon: AlignLeft },
    { value: "center", label: "Centrar", icon: AlignCenter },
    { value: "right", label: "Alinear a la derecha", icon: AlignRight }
];

const VERTICAL: Option<VerticalAlignment>[] = [
    { value: "top", label: "Alinear a la parte superior", icon: AlignVerticalJustifyStart },
    { value: "center", label: "Centrar", icon: AlignVerticalJustifyCenter },
    { value: "bottom", label: "Alinear a la parte inferior", icon: AlignVerticalJustifyEnd }
];

type Props =
    | {
          axis?: "horizontal";
          value: HorizontalAlignment;
          isTextAlign?: boolean;
          onChange(value: HorizontalAlignment): void;
      }
    | {
          axis: "vertical";
          value: VerticalAlignment;
          isTextAlign?: never;
          onChange(value: VerticalAlignment): void;
      };

export default function AlignmentButtons(props: Readonly<Props>) {
    const options: Option<string>[] = props.axis === "vertical" ? VERTICAL : props.isTextAlign ? TEXT : HORIZONTAL;
    const onChange = props.onChange as (value: string) => void;

    return (
        <div className="alignment-buttons">
            {options.map(({ value, label, icon: Icon }) => (
                <button
                    key={value}
                    type="button"
                    className={props.value === value ? "alignment-buttons__button--active" : ""}
                    title={label}
                    aria-label={label}
                    aria-pressed={props.value === value}
                    onClick={() => onChange(value)}
                >
                    <Icon size={15} />
                </button>
            ))}
        </div>
    );
}
