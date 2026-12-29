// components/ui/LanguageSelect.tsx

import { useState } from "react";

import { type Locale, LOCALES, setLocale } from "../../i18n";
import useTranslation from "../../i18n/useTranslation";
import { apiRequest } from "../../lib/api";
import { useToast } from "../../toast/ToastContext";
import { FLAGS } from "./flags";
import Select from "./Select";

/** El ajuste del idioma en las apps. Lo guarda la app de escritorio, que también cambia la bandeja y las notificaciones. */
const SETTING = "application.language";

const OPTIONS = (Object.keys(LOCALES) as Locale[]).map(value => ({
    value,
    label: LOCALES[value].name,
    icon: FLAGS[value]
}));

/** Elige el idioma de la app: se guarda en el equipo y se cambia al momento. */
export default function LanguageSelect() {
    const { locale, t } = useTranslation();
    const { error } = useToast();

    const [saving, setSaving] = useState(false);

    async function change(value: Locale) {
        if (value === locale) return;

        setSaving(true);

        try {
            await apiRequest("/api/settings", { method: "PUT", body: { key: SETTING, value } });
            setLocale(value);
        } catch (exception) {
            error({
                title: t("language.saveFailed"),
                message: exception instanceof Error ? exception.message : undefined
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <Select
            label={t("language.label")}
            size="sm"
            value={locale}
            options={OPTIONS}
            disabled={saving}
            onChange={value => void change(value)}
        />
    );
}
