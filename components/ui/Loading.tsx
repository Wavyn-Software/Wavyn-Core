// components/ui/Loading.tsx

import { LoaderCircle } from "lucide-react";

interface LoadingProps {
    message?: string;
}

export default function Loading({ message }: Readonly<LoadingProps>) {
    return (
        <div className="loading">
            <LoaderCircle
                className="loading__icon"
                size={22}
                strokeWidth={2}
            />

            {message && <span className="loading__message">{message}</span>}
        </div>
    );
}
