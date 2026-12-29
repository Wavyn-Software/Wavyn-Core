// components/Tutorial/Tutorial.tsx

import { CircleHelp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import useTranslation from "../../i18n/useTranslation";
import { isTutorialSeen, markTutorialSeen } from "../../lib/tutorial";
import { findTarget, type TutorialDefinition, type TutorialStep } from "./steps";
import TutorialDialog from "./TutorialDialog";

interface Props {
    tutorial: TutorialDefinition;
    /** false mientras la página carga lo que se va a señalar. */
    ready?: boolean;
}

/** Lo que tardan en pintarse los datos de la página. */
const OPEN_DELAY_MS = 500;

/** El tutorial de una página: se abre solo la primera vez que se entra, y este botón lo repite. */
export default function Tutorial({ tutorial: { id, steps }, ready = true }: Readonly<Props>) {
    const { t } = useTranslation();
    const [shown, setShown] = useState<TutorialStep[] | null>(null);

    const open = useCallback(() => {
        setShown(steps.filter(({ target, image }) => !target || image || findTarget(target)));
    }, [steps]);

    useEffect(() => {
        if (!ready || isTutorialSeen(id)) return;

        const timer = setTimeout(() => {
            markTutorialSeen(id);
            open();
        }, OPEN_DELAY_MS);

        return () => clearTimeout(timer);
    }, [id, ready, open]);

    return (
        <>
            <button
                type="button"
                className="tutorial-button"
                title={t("tutorial.repeat")}
                aria-label={t("tutorial.repeat")}
                disabled={!ready}
                onClick={open}
            >
                <CircleHelp size={14} />
                <span>{t("tutorial.repeat")}</span>
            </button>

            {shown && shown.length > 0 && (
                <TutorialDialog
                    steps={shown}
                    onClose={() => setShown(null)}
                />
            )}
        </>
    );
}
