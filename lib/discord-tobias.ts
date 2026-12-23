import crypto from "node:crypto";

const DISCORD_PING = 1;
const DISCORD_APPLICATION_COMMAND = 2;
const DISCORD_CHANNEL_MESSAGE_WITH_SOURCE = 4;
const EPHEMERAL = 64;
const WEBHOOK_TIMEOUT_MS = 2500;
const IDEA_PREVIEW_LIMIT = 120;
const COMMAND_NAME = "tobias";

type DiscordUser = {
  id?: string;
  username?: string;
  global_name?: string | null;
};

type DiscordOption = {
  name?: string;
  value?: unknown;
};

type DiscordInteraction = {
  type?: number;
  guild_id?: string;
  channel_id?: string;
  member?: { user?: DiscordUser };
  user?: DiscordUser;
  data?: {
    name?: string;
    options?: DiscordOption[];
  };
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function ephemeral(content: string) {
  return json({
    type: DISCORD_CHANNEL_MESSAGE_WITH_SOURCE,
    data: { flags: EPHEMERAL, content },
  });
}

function reply(content: string) {
  return json({
    type: DISCORD_CHANNEL_MESSAGE_WITH_SOURCE,
    data: { content },
  });
}

function discordPublicKey(hex: string) {
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) return null;
  try {
    return crypto.createPublicKey({
      key: {
        kty: "OKP",
        crv: "Ed25519",
        x: Buffer.from(hex, "hex").toString("base64url"),
      },
      format: "jwk",
    });
  } catch {
    return null;
  }
}

export function verifyDiscordSignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null,
  publicKeyHex: string | undefined,
) {
  if (!publicKeyHex || !signature || !timestamp) return false;
  if (!/^[0-9a-fA-F]{128}$/.test(signature)) return false;
  const publicKeyObj = discordPublicKey(publicKeyHex);
  if (!publicKeyObj) return false;
  try {
    return crypto.verify(
      null,
      Buffer.from(timestamp + rawBody),
      publicKeyObj,
      Buffer.from(signature, "hex"),
    );
  } catch {
    return false;
  }
}

export function signWebhookBody(body: string, secret: string, unixSeconds: number) {
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`${unixSeconds}.${body}`)
    .digest("hex");
  return `t=${unixSeconds},v1=${digest}`;
}

function optionValue(options: DiscordOption[] | undefined, names: string[]) {
  const match = options?.find((option) => option.name && names.includes(option.name));
  return typeof match?.value === "string" ? match.value.trim() : "";
}

function truncateIdea(idea: string) {
  if (idea.length <= IDEA_PREVIEW_LIMIT) return idea;
  return `${idea.slice(0, IDEA_PREVIEW_LIMIT - 1)}…`;
}

function allowedChannelIds() {
  const raw = process.env.DISCORD_ALLOWED_CHANNEL_ID;
  if (!raw) return null;
  const ids = raw.split(",").map((id) => id.trim()).filter(Boolean);
  return ids.length ? ids : null;
}

function requesterFrom(interaction: DiscordInteraction) {
  const user = interaction.member?.user ?? interaction.user;
  return {
    id: user?.id ?? null,
    username: user?.username ?? null,
    global_name: user?.global_name ?? null,
  };
}

async function forwardToBot(payload: unknown) {
  const url = process.env.BOT_WEBHOOK_URL;
  const secret = process.env.BOT_WEBHOOK_SECRET;
  if (!url || !secret) return false;

  const body = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Rosco-Signature": signWebhookBody(body, secret, timestamp),
      },
      body,
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function handleDiscordInteraction(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("X-Signature-Ed25519");
  const timestamp = req.headers.get("X-Signature-Timestamp");

  if (!verifyDiscordSignature(rawBody, signature, timestamp, process.env.DISCORD_PUBLIC_KEY)) {
    return new Response("invalid request signature", { status: 401 });
  }

  let interaction: DiscordInteraction;
  try {
    interaction = JSON.parse(rawBody) as DiscordInteraction;
  } catch {
    return new Response("invalid json", { status: 400 });
  }

  if (interaction.type === DISCORD_PING) {
    return json({ type: DISCORD_PING });
  }

  if (interaction.type !== DISCORD_APPLICATION_COMMAND || interaction.data?.name !== COMMAND_NAME) {
    return ephemeral("Unknown command.");
  }

  const allowed = allowedChannelIds();
  if (allowed && !allowed.includes(interaction.channel_id ?? "")) {
    return ephemeral("Use /tobias in the #dev channel.");
  }

  const idea =
    optionValue(interaction.data.options, ["idea"]) ||
    optionValue(interaction.data.options, ["message"]);
  if (!idea) {
    return ephemeral("Please include an idea with /tobias.");
  }

  const repo = optionValue(interaction.data.options, ["repo"]) || null;
  const payload = {
    source: "discord",
    command: COMMAND_NAME,
    idea,
    repo,
    requester: requesterFrom(interaction),
    channel_id: interaction.channel_id ?? null,
    guild_id: interaction.guild_id ?? null,
  };

  const forwarded = await forwardToBot(payload);
  if (!forwarded) {
    return ephemeral("Could not send this request for approval. Try again in a moment.");
  }

  return reply(`Sent to Tobias for Matthew's approval: "${truncateIdea(idea)}"`);
}
