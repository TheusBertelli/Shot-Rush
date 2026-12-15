// Cosmetic expansion, with the true damage radius visible before fade-out.
// Both the sphere and shock ring use the same weapon blast value as damage.
export function blastVisual(radius, life, duration) {
    const t = Math.max(0, Math.min(1, 1 - life / duration));
    const grow = Math.min(1, t / .65);
    return { radius: radius * (.04 + .96 * (1 - (1 - grow) ** 2)), opacity: t < .65 ? 1 - .38 * t / .65 : .62 * Math.max(0, (1 - t) / .35) };
}
