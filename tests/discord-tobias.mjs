import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { handleDiscordInteraction, signWebhookBody } from "../lib/discord-tobias.ts";

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const publicKeyHex = Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("hex");

function signedRequest(body, { signature, timestamp, key = privateKey } = {}) {
  const rawBody = typeof body === "string" ? body : JSON.stringify(body);
  const ts = timestamp ?? String(Math.floor(Date.now() / 1000));
  const sig =
    signature ??
    crypto.sign(null, Buffer.from(ts + rawBody), key).toString("hex");
  return new Request("http://localhost/api/discord/tobias", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Signature-Ed25519": sig,
      "X-Signature-Timestamp": ts,
    },
    body: rawBody,
  });
}

function tobiasInteraction(overrides = {}) {
  return {
    type: 2,
    guild_id: "guild-1",
    channel_id: "dev-channel",
    member: {
      user: {
        id: "user-1",
        username: "teammate",
        global_name: "Team Mate",
      },
    },
    data: {
      name: "tobias",
      options: [
        { name: "idea", type: 3, value: "Add a dark mode toggle" },
        { name: "repo", type: 3, value: "mayhem-notes-web" },
      ],
    },
    ...overrides,
  };
}

test("invalid signature returns 401", async () => {
  process.env.DISCORD_PUBLIC_KEY = publicKeyHex;
  const response = await handleDiscordInteraction(
    signedRequest({ type: 1 }, { signature: "ab".repeat(64) }),
  );
  assert.equal(response.status, 401);
});

test("missing DISCORD_PUBLIC_KEY returns 401", async () => {
  delete process.env.DISCORD_PUBLIC_KEY;
  const response = await handleDiscordInteraction(signedRequest({ type: 1 }));
  assert.equal(response.status, 401);
});

test("valid Ed25519 PING returns type 1", async () => {
  process.env.DISCORD_PUBLIC_KEY = publicKeyHex;
  const response = await handleDiscordInteraction(signedRequest({ type: 1 }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { type: 1 });
});

test("channel allowlist rejects other channels", async () => {
  process.env.DISCORD_PUBLIC_KEY = publicKeyHex;
  process.env.DISCORD_ALLOWED_CHANNEL_ID = "dev-channel,other-dev";
  const response = await handleDiscordInteraction(
    signedRequest(tobiasInteraction({ channel_id: "general" })),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    type: 4,
    data: { flags: 64, content: "Use /tobias in the #dev channel." },
  });
  delete process.env.DISCORD_ALLOWED_CHANNEL_ID;
});

test("valid /tobias forwards a signed payload and confirms to Discord", async (t) => {
  process.env.DISCORD_PUBLIC_KEY = publicKeyHex;
  process.env.DISCORD_ALLOWED_CHANNEL_ID = "dev-channel";
  process.env.BOT_WEBHOOK_URL = "https://bot.example/webhook";
  process.env.BOT_WEBHOOK_SECRET = "test-webhook-secret";

  let captured;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    captured = { url, init };
    return new Response("ok", { status: 200 });
  });

  const response = await handleDiscordInteraction(signedRequest(tobiasInteraction()));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    type: 4,
    data: { content: 'Sent to Tobias for Matthew\'s approval: "Add a dark mode toggle"' },
  });

  assert.equal(captured.url, "https://bot.example/webhook");
  assert.equal(captured.init.method, "POST");
  assert.equal(captured.init.headers["Content-Type"], "application/json");

  const payload = JSON.parse(captured.init.body);
  assert.deepEqual(payload, {
    source: "discord",
    command: "tobias",
    idea: "Add a dark mode toggle",
    repo: "mayhem-notes-web",
    requester: {
      id: "user-1",
      username: "teammate",
      global_name: "Team Mate",
    },
    channel_id: "dev-channel",
    guild_id: "guild-1",
  });

  const header = captured.init.headers["X-Rosco-Signature"];
  const match = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(header);
  assert.ok(match, `unexpected signature header: ${header}`);
  const [, timestamp, digest] = match;
  const expected = crypto
    .createHmac("sha256", "test-webhook-secret")
    .update(`${timestamp}.${captured.init.body}`)
    .digest("hex");
  assert.equal(digest, expected);
  assert.equal(header, signWebhookBody(captured.init.body, "test-webhook-secret", Number(timestamp)));

  delete process.env.DISCORD_ALLOWED_CHANNEL_ID;
  delete process.env.BOT_WEBHOOK_URL;
  delete process.env.BOT_WEBHOOK_SECRET;
});

test("missing webhook config returns an ephemeral error", async () => {
  process.env.DISCORD_PUBLIC_KEY = publicKeyHex;
  delete process.env.BOT_WEBHOOK_URL;
  delete process.env.BOT_WEBHOOK_SECRET;
  const response = await handleDiscordInteraction(signedRequest(tobiasInteraction()));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.type, 4);
  assert.equal(body.data.flags, 64);
  assert.match(body.data.content, /Could not send this request/);
});
