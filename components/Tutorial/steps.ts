// components/Tutorial/steps.ts

import type { MessageKey } from "../../i18n";

export interface TutorialStep {
    title: MessageKey;
    text: MessageKey;
    /** Selector de lo que se señala. Si no está en la página, el paso se muestra centrado con su imagen y, sin imagen, se salta. */
    target?: string;
    /** Captura para lo que no se ve en la página: `public/tutorial/<idioma>/<imagen>.webp` de la app. */
    image?: string;
}

/** Un tutorial. Varias páginas iguales pueden compartirlo: se muestra solo en la primera que se abra. */
export interface TutorialDefinition {
    id: string;
    steps: readonly TutorialStep[];
}

export function findTarget(selector: string | undefined) {
    const element = selector ? document.querySelector<HTMLElement>(selector) : null;

    return element && element.getClientRects().length > 0 ? element : null;
}
