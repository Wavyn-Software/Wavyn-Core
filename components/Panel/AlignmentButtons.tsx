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

import useTranslation from "../../i18n/useTranslation";
import type { MessageKey } from "../../i18n";
import type { HorizontalAlignment } from "../../shared/Alignment";
type VerticalAlignment = "top" | "center" | "bottom";

interface Option<T extends string> {
    value: T;
    label: MessageKey;
    icon: LucideIcon;
}

const HORIZONTAL: Option<HorizontalAlignment>[] = [
    { value: "left", label: "alignment.left", icon: AlignHorizontalJustifyStart },
    { value: "center", label: "alignment.center", icon: AlignHorizontalJustifyCenter },
    { value: "right", label: "alignment.right", icon: AlignHorizontalJustifyEnd }
];

const TEXT: Option<HorizontalAlignment>[] = [
    { value: "left", label: "alignment.left", icon: AlignLeft },
    { value: "center", label: "alignment.center", icon: AlignCenter },
    { value: "right", label: "alignment.right", icon: AlignRight }
];

const VERTICAL: Option<VerticalAlignment>[] = [
    { value: "top", label: "alignment.top", icon: AlignVerticalJustifyStart },
    { value: "center", label: "alignment.center", icon: AlignVerticalJustifyCenter },
    { value: "bottom", label: "alignment.bottom", icon: AlignVerticalJustifyEnd }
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
    const { t } = useTranslation();

    const options: Option<string>[] = props.axis === "vertical" ? VERTICAL : props.isTextAlign ? TEXT : HORIZONTAL;
    const onChange = props.onChange as (value: string) => void;

    return (
        <div className="alignment-buttons">
            {options.map(({ value, label, icon: Icon }) => (
                <button
                    key={value}
                    type="button"
                    className={props.value === value ? "alignment-buttons__button--active" : ""}
                    title={t(label)}
                    aria-label={t(label)}
                    aria-pressed={props.value === value}
                    onClick={() => onChange(value)}
                >
                    <Icon size={15} />
                </button>
            ))}
        </div>
    );
}
