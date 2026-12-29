// components/ui/flags.tsx

import type { ComponentType, CSSProperties, ReactNode } from "react";

import type { Locale } from "../../i18n";

interface Props {
    size?: number;
    className?: string;
    style?: CSSProperties;
}

/** Una bandera como la de los emojis. Dibujada: Windows no tiene los de las banderas y mostraría las letras («ES»). */
function Flag({ size = 14, className, style, children }: Readonly<Props & { children: ReactNode }>) {
    return (
        <svg
            className={className}
            style={{ borderRadius: 2, ...style }}
            width={size * 1.4}
            height={size}
            viewBox="0 0 28 20"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
}

function Spain(props: Readonly<Props>) {
    return (
        <Flag {...props}>
            <path
                fill="#c60b1e"
                d="M0 0h28v20H0z"
            />
            <path
                fill="#ffc400"
                d="M0 5h28v10H0z"
            />
            <path
                fill="#c60b1e"
                d="M6.5 7.5h4.5v3.5a2.25 2.25 0 0 1-4.5 0z"
            />
        </Flag>
    );
}

function UnitedKingdom(props: Readonly<Props>) {
    return (
        <Flag {...props}>
            <path
                fill="#012169"
                d="M0 0h28v20H0z"
            />
            <path
                stroke="#fff"
                strokeWidth="4"
                d="m0 0 28 20M28 0 0 20"
            />
            <path
                stroke="#c8102e"
                strokeWidth="1.6"
                d="m0 0 28 20M28 0 0 20"
            />
            <path
                stroke="#fff"
                strokeWidth="6.6"
                d="M14 0v20M0 10h28"
            />
            <path
                stroke="#c8102e"
                strokeWidth="4"
                d="M14 0v20M0 10h28"
            />
        </Flag>
    );
}

/** La bandera de cada idioma, para elegirlo. */
export const FLAGS: Record<Locale, ComponentType<Props>> = { es: Spain, en: UnitedKingdom };
