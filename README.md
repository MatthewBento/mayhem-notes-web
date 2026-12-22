# Mayhem Notes website

Landing and download site for [Mayhem Notes](https://github.com/MatthewBento/mayhem-notes), a lightweight Windows companion for League of Legends.

## Develop

```bash
npm install
npm run dev
```

The homepage reads the latest GitHub Release for version, download URLs, file sizes, and SHA256 hashes, and falls back to the verified `v0.3.1` values if GitHub is unavailable.

## Build

```bash
npm run build
npm start
```

## Release checks

Run `node --test tests/release.mjs` with Node 24. Before updating the saved
release, compare both exact filenames, tag, publication time, byte sizes and
SHA-256 values with the published application release. Update the whole
snapshot together. The live lookup requires both versioned GitHub URLs and
asset digests (or unambiguous filename-first hashes when digests are absent).
Incomplete results show the labelled saved release. Verify both links and
PowerShell commands in the browser. Check the screenshot and checksum dialogs
with Tab, Shift+Tab and Escape on desktop and mobile.
