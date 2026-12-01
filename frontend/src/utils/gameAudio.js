const SOUND_PREFERENCE_KEY = "game-sound-enabled";

let audioContext;
let audioUnlocked = false;

const soundCues = {
    selection: [{ frequency: 520, duration: 0.07, offset: 0, volume: 0.045 }],
    countdown: [{ frequency: 740, duration: 0.1, offset: 0, volume: 0.055 }],
    correct: [
        { frequency: 660, duration: 0.12, offset: 0, volume: 0.06 },
        { frequency: 880, duration: 0.16, offset: 0.12, volume: 0.06 },
    ],
    incorrect: [{ frequency: 220, duration: 0.2, offset: 0, volume: 0.05 }],
};

function getAudioContext() {
    if (typeof window === "undefined" || !window.AudioContext) return null;

    try {
        audioContext ??= new window.AudioContext();
        return audioContext;
    } catch (error) {
        console.warn("Não foi possível iniciar o áudio do jogo.", error);
        return null;
    }
}

function resumeContext(context) {
    if (context.state === "running") return Promise.resolve();
    return context.resume();
}

export function readSoundPreference() {
    if (typeof window === "undefined") return true;

    try {
        return window.localStorage.getItem(SOUND_PREFERENCE_KEY) !== "false";
    } catch (error) {
        console.warn("Não foi possível ler a preferência de som.", error);
        return true;
    }
}

export function saveSoundPreference(enabled) {
    if (typeof window === "undefined") return;

    try {
        window.localStorage.setItem(SOUND_PREFERENCE_KEY, String(enabled));
    } catch (error) {
        console.warn("Não foi possível guardar a preferência de som.", error);
    }
}

export function unlockGameAudio() {
    const context = getAudioContext();
    if (!context) return;

    audioUnlocked = true;
    void resumeContext(context).catch((error) => {
        console.warn("O browser não permitiu iniciar o áudio do jogo.", error);
    });
}

export function playGameSound(cue, enabled) {
    const notes = soundCues[cue];
    if (!enabled || !audioUnlocked || !notes) return;

    const context = getAudioContext();
    if (!context) return;

    function scheduleNotes() {
        const now = context.currentTime;

        notes.forEach(({ frequency, duration, offset, volume }) => {
            const startAt = now + offset;
            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.type = "sine";
            oscillator.frequency.setValueAtTime(frequency, startAt);
            gain.gain.setValueAtTime(0.0001, startAt);
            gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.01);
            gain.gain.setValueAtTime(volume, startAt + duration - 0.02);
            gain.gain.exponentialRampToValueAtTime(
                0.0001,
                startAt + duration
            );

            oscillator.connect(gain);
            gain.connect(context.destination);
            oscillator.start(startAt);
            oscillator.stop(startAt + duration);
        });
    }

    if (context.state === "running") {
        scheduleNotes();
        return;
    }

    void resumeContext(context)
        .then(scheduleNotes)
        .catch((error) => {
            console.warn("Não foi possível reproduzir o som do jogo.", error);
        });
}
