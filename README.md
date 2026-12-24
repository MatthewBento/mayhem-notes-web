# Mayhem Notes website

Landing and download site for [Mayhem Notes](https://github.com/MatthewBento/mayhem-notes), a lightweight Windows companion for League of Legends.

## Develop

```bash
npm install
npm run dev
```

The homepage reads the latest GitHub Release for version, download URLs, file sizes, and SHA256 hashes, and falls back to the verified `v0.6.6` portable build if GitHub is unavailable. Recent tags may ship portable-only; when a matching Setup installer is on the release, both downloads are shown.

## Build

```bash
npm run build
npm start
```

## Discord `/tobias`

`POST /api/discord/tobias` is the Discord Interactions endpoint for Tobias. In `#dev`, `/tobias <idea>` forwards a signed payload to Tobias for Matthew's approval.

Set these environment variables on the site:

- `DISCORD_PUBLIC_KEY` — Discord application public key (hex)
- `DISCORD_ALLOWED_CHANNEL_ID` — optional comma-separated channel IDs; when set, `/tobias` is limited to those channels
- `BOT_WEBHOOK_URL` — Tobias approval webhook
- `BOT_WEBHOOK_SECRET` — HMAC secret for `X-Rosco-Signature`

Register the slash command with `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN`, and optional `DISCORD_GUILD_ID`:

```bash
node scripts/register-discord-command.mjs
```

Point the Discord application's Interactions Endpoint URL at `https://<your-domain>/api/discord/tobias`.

## Release checks

Run `node --test tests/release.mjs` with Node 24. Before updating the saved
release, compare both exact filenames, tag, publication time, byte sizes and
SHA-256 values with the published application release. Update the whole
snapshot together. The live lookup requires a verified portable asset (versioned
GitHub URL plus digest or unambiguous filename-first hash when digests are
absent). A matching Setup installer on the same tag is included when present.
Incomplete results show the labelled saved release. Verify both links and
PowerShell commands in the browser. Check the screenshot and checksum dialogs
with Tab, Shift+Tab and Escape on desktop and mobile.
