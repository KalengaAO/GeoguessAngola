import assert from "node:assert/strict";
import { test } from "node:test";
import {
    playGameSound,
    readSoundPreference,
    saveSoundPreference,
    unlockGameAudio,
} from "./gameAudio.js";

test("stores the sound preference and only plays enabled cues after user interaction", (t) => {
    const previousWindow = globalThis.window;
    const storedValues = new Map();
    const oscillators = [];

    class FakeAudioContext {
        state = "suspended";
        currentTime = 1;
        destination = {};

        resume() {
            this.state = "running";
            return Promise.resolve();
        }

        createOscillator() {
            const oscillator = {
                frequency: { setValueAtTime() {} },
                connect() {},
                start() {},
                stop() {},
            };
            oscillators.push(oscillator);
            return oscillator;
        }

        createGain() {
            return {
                gain: {
                    setValueAtTime() {},
                    exponentialRampToValueAtTime() {},
                },
                connect() {},
            };
        }
    }

    globalThis.window = {
        AudioContext: FakeAudioContext,
        localStorage: {
            getItem(key) {
                return storedValues.get(key) ?? null;
            },
            setItem(key, value) {
                storedValues.set(key, value);
            },
        },
    };

    t.after(() => {
        if (previousWindow === undefined) {
            delete globalThis.window;
        } else {
            globalThis.window = previousWindow;
        }
    });

    assert.equal(readSoundPreference(), true);
    saveSoundPreference(false);
    assert.equal(readSoundPreference(), false);
    saveSoundPreference(true);

    playGameSound("selection", true);
    assert.equal(oscillators.length, 0);

    unlockGameAudio();
    playGameSound("correct", true);
    assert.equal(oscillators.length, 2);

    playGameSound("selection", false);
    assert.equal(oscillators.length, 2);
});
