// i18n/useTranslation.ts

import { useMemo, useSyncExternalStore } from "react";

import { formatDate, formatNumber, getLocale, type MessageKey, type MessageParams, setLocale, subscribeLocale, t } from "./index";

/**
 * Los textos en el idioma actual. El componente se vuelve a pintar al cambiarlo, y las funciones son otras: valen como
 * dependencia de `useMemo`.
 */
export default function useTranslation() {
    const locale = useSyncExternalStore(subscribeLocale, getLocale, getLocale);

    return useMemo(
        () => ({
            locale,
            setLocale,
            t: (key: MessageKey, params?: MessageParams) => t(key, params),
            formatDate: (...args: Parameters<typeof formatDate>) => formatDate(...args),
            formatNumber: (...args: Parameters<typeof formatNumber>) => formatNumber(...args)
        }),
        [locale]
    );
}
