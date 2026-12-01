import { useCallback } from "react";
import { playGameSound, unlockGameAudio } from "../utils/gameAudio";
import { celebrateGameEvent } from "../utils/gameConfetti";

export default function useGameEffects() {
    const playSound = useCallback((cue) => playGameSound(cue), []);

    const celebrate = useCallback((event) => {
        celebrateGameEvent(event);
    }, []);

    return {
        unlockAudio: unlockGameAudio,
        playSound,
        celebrate,
    };
}
