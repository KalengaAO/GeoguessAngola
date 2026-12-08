import assert from "node:assert/strict";
import { test } from "node:test";
import {
    playGameSound,
    unlockGameAudio,
} from "./gameAudio.js";

test("plays game sound cues after a user interaction unlocks browser audio", (t) => {
    const previousWindow = globalThis.window;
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
    };

    t.after(() => {
        if (previousWindow === undefined) {
            delete globalThis.window;
        } else {
            globalThis.window = previousWindow;
        }
    });

    playGameSound("selection");
    assert.equal(oscillators.length, 0);

    unlockGameAudio();
    playGameSound("correct");
    assert.equal(oscillators.length, 2);

    playGameSound("selection");
    assert.equal(oscillators.length, 3);
});
