// components/Tutorial/TutorialDialog.tsx

import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { type CSSProperties, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { DEFAULT_LOCALE } from "../../i18n";
import useTranslation from "../../i18n/useTranslation";
import { type Box, clipBox, placeCard } from "../../lib/tutorial";
import { findTarget, type TutorialStep } from "./steps";
import StableLabel from "../ui/StableLabel";

interface Props {
    steps: readonly TutorialStep[];
    onClose: () => void;
}

interface Layout {
    target: Box | null;
    card: { left: number; top: number };
}

const imageUrl = (locale: string, image: string) => `/tutorial/${locale}/${image}.webp`;

/** Los pasos, de uno en uno: oscurece la página, señala el elemento de cada paso y lo explica al lado. */
export default function TutorialDialog({ steps, onClose }: Readonly<Props>) {
    const { t, locale } = useTranslation();
    const titleId = useId();
    const textId = useId();

    const dialogRef = useRef<HTMLDialogElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const nextRef = useRef<HTMLButtonElement>(null);

    const [index, setIndex] = useState(0);
    const [layout, setLayout] = useState<Layout | null>(null);

    const step = steps[index];
    const { target, image } = step;
    const last = index === steps.length - 1;
    // La captura es para lo que no está en la página; si está, se señala.
    const showImage = image !== undefined && !findTarget(target);

    // Un <dialog> modal: por encima de todo, y el foco y el ratón no llegan a la página.
    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) dialog.showModal();
    }, []);

    useEffect(() => {
        findTarget(target)?.scrollIntoView({ block: "nearest", inline: "nearest" });
        nextRef.current?.focus({ preventScroll: true });
    }, [target, index]);

    // La página puede moverse por debajo (termina de cargar, cambia de tamaño): se mira en cada fotograma.
    useLayoutEffect(() => {
        let frame = 0;
        let previous = "";

        function update() {
            const card = cardRef.current;

            if (card) {
                const viewport = { width: window.innerWidth, height: window.innerHeight };
                const rect = findTarget(target)?.getBoundingClientRect();
                const box = rect ? clipBox(rect, viewport) : null;
                const next: Layout = {
                    target: box,
                    card: placeCard(box, { width: card.offsetWidth, height: card.offsetHeight }, viewport)
                };
                const key = JSON.stringify(next);

                if (key !== previous) {
                    previous = key;
                    setLayout(next);
                }
            }

            frame = requestAnimationFrame(update);
        }

        update();

        return () => cancelAnimationFrame(frame);
    }, [target]);

    function handleKeyDown(event: KeyboardEvent) {
        if (event.key === "ArrowRight" && !last) setIndex(index + 1);
        else if (event.key === "ArrowLeft" && index > 0) setIndex(index - 1);
        else return;

        event.preventDefault();
    }

    const cardStyle: CSSProperties = layout ? layout.card : { visibility: "hidden" };

    return createPortal(
        <dialog
            ref={dialogRef}
            className={`tutorial ${layout?.target ? "" : "tutorial--centered"}`}
            aria-labelledby={titleId}
            aria-describedby={textId}
            onKeyDown={handleKeyDown}
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
        >
            {layout?.target && (
                <div
                    className="tutorial__target"
                    style={{ ...layout.target }}
                />
            )}

            <div
                ref={cardRef}
                className={`tutorial__card ${showImage ? "tutorial__card--image" : ""}`}
                style={cardStyle}
            >
                <header className="tutorial__header">
                    <span>{t("tutorial.step", { step: index + 1, total: steps.length })}</span>

                    <button
                        type="button"
                        className="tutorial__close"
                        title={t("tutorial.skip")}
                        aria-label={t("tutorial.skip")}
                        onClick={onClose}
                    >
                        <X size={15} />
                    </button>
                </header>

                {showImage && (
                    <img
                        key={image}
                        className="tutorial__image"
                        src={imageUrl(locale, image)}
                        alt=""
                        onError={({ currentTarget }) => {
                            const fallback = imageUrl(DEFAULT_LOCALE, image);

                            if (!currentTarget.src.endsWith(fallback)) currentTarget.src = fallback;
                            else currentTarget.hidden = true;
                        }}
                    />
                )}

                <div
                    className="tutorial__content"
                    aria-live="polite"
                >
                    <h2 id={titleId}>{t(step.title)}</h2>
                    <p id={textId}>{t(step.text)}</p>
                </div>

                <footer className="tutorial__footer">
                    <span
                        className="tutorial__dots"
                        aria-hidden="true"
                    >
                        {steps.map(({ title }, position) => (
                            <span
                                key={title}
                                className={position === index ? "tutorial__dot tutorial__dot--active" : "tutorial__dot"}
                            />
                        ))}
                    </span>

                    {index > 0 && (
                        <button
                            type="button"
                            className="panel-button"
                            onClick={() => setIndex(index - 1)}
                        >
                            <ArrowLeft size={14} />
                            {t("tutorial.previous")}
                        </button>
                    )}

                    <button
                        ref={nextRef}
                        type="button"
                        className="panel-button panel-button--primary"
                        onClick={() => (last ? onClose() : setIndex(index + 1))}
                    >
                        <StableLabel
                            options={[t("tutorial.next"), t("tutorial.finish")]}
                            current={last ? 1 : 0}
                        />
                        {last ? <Check size={14} /> : <ArrowRight size={14} />}
                    </button>
                </footer>
            </div>
        </dialog>,
        document.body
    );
}
