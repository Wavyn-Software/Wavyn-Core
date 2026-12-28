// lib/compareVersions.ts

/** Compara dos versiones semver (acepta el prefijo "v"): -1 si current < latest, 1 si es mayor y 0 si son iguales. */
export function compareVersions(current: string, latest: string): number {
    const currentParts = current.replace(/^v/, "").split(".").map(Number);
    const latestParts = latest.replace(/^v/, "").split(".").map(Number);

    const length = Math.max(currentParts.length, latestParts.length);

    for (let i = 0; i < length; i++) {
        const currentPart = currentParts[i] ?? 0;
        const latestPart = latestParts[i] ?? 0;

        if (currentPart < latestPart) {
            return -1;
        }

        if (currentPart > latestPart) {
            return 1;
        }
    }

    return 0;
}
