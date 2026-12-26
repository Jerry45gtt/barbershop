import test from "node:test";
import assert from "node:assert/strict";
import { authOrigin, newSessionToken, tokenHash } from "../lib/auth";

test("админ-вход закрыт без явной настройки и не принимает небезопасный origin в production", () => {
  const old = { enabled: process.env.ADMIN_AUTH_ENABLED, origin: process.env.APP_ORIGIN, nodeEnv: process.env.NODE_ENV };
  try {
    Object.assign(process.env, { ADMIN_AUTH_ENABLED: "false", APP_ORIGIN: "https://example.com", NODE_ENV: "production" });
    assert.equal(authOrigin(), null);
    process.env.ADMIN_AUTH_ENABLED = "true";
    process.env.APP_ORIGIN = "http://example.com";
    assert.equal(authOrigin(), null);
    process.env.APP_ORIGIN = "https://example.com/path";
    assert.equal(authOrigin(), null);
    process.env.APP_ORIGIN = "https://example.com";
    assert.equal(authOrigin(), "https://example.com");
  } finally {
    for (const [key, value] of Object.entries({ ADMIN_AUTH_ENABLED: old.enabled, APP_ORIGIN: old.origin, NODE_ENV: old.nodeEnv })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test("токен сессии создаётся случайным и сохраняется в виде хеша", () => {
  const first = newSessionToken();
  const second = newSessionToken();
  assert.match(first, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(first, second);
  assert.match(tokenHash(first), /^[a-f0-9]{64}$/);
  assert.notEqual(tokenHash(first), first);
});
