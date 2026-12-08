import assert from "node:assert/strict";
import { test } from "node:test";
import { getGoogleSignInErrorMessage } from "./googleAuthErrors.js";

test("explains that Google authentication cannot silently link an existing account", () => {
    assert.match(
        getGoogleSignInErrorMessage({ response: { status: 409 } }),
        /Já existe uma conta com este email/
    );
});

test("shows a clear message when the backend Google client is not configured", () => {
    assert.match(
        getGoogleSignInErrorMessage({ response: { status: 503 } }),
        /não está configurado no servidor/
    );
});

test("uses the standard API error formatting for other failures", () => {
    assert.equal(
        getGoogleSignInErrorMessage({
            response: {
                status: 500,
                data: { detail: "Erro temporário." },
            },
        }),
        "Erro temporário."
    );
});
