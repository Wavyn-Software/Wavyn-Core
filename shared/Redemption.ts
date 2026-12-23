// shared/Redemption.ts

/**
 * Estado de un canje de recompensa (puntos del canal de Twitch, recompensas de Kick).
 * Twitch: UNFULFILLED / FULFILLED / CANCELED. Kick: pending / accepted / rejected.
 */
export type RedemptionStatus = "pending" | "fulfilled" | "canceled";

export interface RedemptionInfo {
    /** Id del canje en la plataforma. */
    id: string;

    rewardId: string;

    rewardTitle: string;

    /** Puntos que ha costado. */
    cost: number;

    status: RedemptionStatus;

    /**
     * Wavyn puede completarlo o rechazarlo. Twitch y Kick solo lo permiten con las recompensas creadas por la app de
     * Wavyn; el resto solo se gestionan desde la plataforma.
     */
    manageable: boolean;
}
