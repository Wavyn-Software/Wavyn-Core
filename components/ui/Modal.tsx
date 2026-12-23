// components/ui/Modal.tsx

import { X } from "lucide-react";
import { type MouseEvent, type PropsWithChildren, useEffect } from "react";

interface Props extends PropsWithChildren {
    open: boolean;

    title?: string;

    size?: "sm" | "md" | "lg";

    closeOnOverlay?: boolean;

    onClose(): void;
}

export default function Modal({ open, title, size = "md", closeOnOverlay = true, onClose, children }: Readonly<Props>) {
    useEffect(() => {
        if (!open) {
            return;
        }

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        document.addEventListener("keydown", onKeyDown);

        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", onKeyDown);

            document.body.style.overflow = "";
        };
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    function handleOverlayClick(event: MouseEvent<HTMLDivElement>) {
        if (!closeOnOverlay) {
            return;
        }

        if (event.target === event.currentTarget) {
            onClose();
        }
    }

    return (
        <div
            className="modal-overlay"
            onClick={handleOverlayClick}
        >
            <div className={`modal modal--${size}`}>
                <div className="modal-header">
                    <h2>{title}</h2>

                    <button
                        type="button"
                        className="modal-close"
                        onClick={onClose}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="modal-content">{children}</div>
            </div>
        </div>
    );
}
