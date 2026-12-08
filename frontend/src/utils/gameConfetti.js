import confetti from "canvas-confetti";

const celebrations = {
    "high-score": { particleCount: 48, spread: 58, origin: { y: 0.7 } },
    completion: { particleCount: 85, spread: 68, origin: { y: 0.65 } },
    winner: { particleCount: 110, spread: 75, origin: { y: 0.6 } },
    correct: { particleCount: 42, spread: 52, origin: { y: 0.72 } },
};

export function celebrateGameEvent(event) {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const options = celebrations[event];
    if (!options) return;

    confetti({
        ...options,
        colors: ["#ffc629", "#f7f3e8", "#cf2838", "#34a853"],
        disableForReducedMotion: true,
        ticks: 170,
    });
}
