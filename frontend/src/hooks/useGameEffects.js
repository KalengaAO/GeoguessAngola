import { useCallback, useState } from "react";
import {
    playGameSound,
    readSoundPreference,
    saveSoundPreference,
    unlockGameAudio,
} from "../utils/gameAudio";
import { celebrateGameEvent } from "../utils/gameConfetti";

export default function useGameEffects() {
    const [soundEnabled, setSoundEnabled] = useState(readSoundPreference);

    const toggleSound = useCallback(() => {
        const next = !soundEnabled;
        setSoundEnabled(next);
        saveSoundPreference(next);
        if (next) unlockGameAudio();
    }, [soundEnabled]);

    const playSound = useCallback(
        (cue) => playGameSound(cue, soundEnabled),
        [soundEnabled]
    );

    const celebrate = useCallback((event) => {
        celebrateGameEvent(event);
    }, []);

    return {
        soundEnabled,
        toggleSound,
        unlockAudio: unlockGameAudio,
        playSound,
        celebrate,
    };
}
