export function maskNid(nid: string): string {
    const clean = nid.trim();
    if (clean.length < 4) return "••••";
    return `•••• •••• •••• ${clean.slice(-4)}`;
}

export function generateRoomCode(category: "TICKETS" | "SUBSCRIPTIONS"): string {
    const prefix = category === "TICKETS" ? "TKT" : "SUB";
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const num = Math.floor(100 + Math.random() * 899);
    const suffix = chars[Math.floor(Math.random() * chars.length)];
    return `TM-${prefix}-${num}${suffix}`;
}

export function computeReliabilityScore(params: {
    verified: boolean;
    successfulSales: number;
    successfulPurchases: number;
    disputeCount: number;
    refundCount: number;
    avgRating: number;
    createdAt: Date;
    strikes: number;
}): number {
    const totalTx = params.successfulSales + params.successfulPurchases;
    if (totalTx === 0) return params.verified ? 80 : 0;
    const months = Math.max(
        0,
        (Date.now() - params.createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30),
    );
    const disputeRate = params.disputeCount / Math.max(1, totalTx);
    const refundRate = params.refundCount / Math.max(1, totalTx);
    const ratingBonus = (params.avgRating / 5) * 18;
    const ageBonus = Math.min(10, months * 0.5);
    const strikePenalty = params.strikes * 14;
    const raw =
        76 + ratingBonus + ageBonus - disputeRate * 40 - refundRate * 30 - strikePenalty;
    return Math.max(15, Math.min(100, Math.round(raw)));
}
