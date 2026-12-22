export type ReleaseAsset = {
  name: string;
  size: number;
  sizeLabel: string;
  url: string;
};

export type ReleaseInfo = {
  tag: string;
  version: string;
  publishedAt: string;
  publishedLabel: string;
  releaseUrl: string;
  setup: ReleaseAsset;
  portable: ReleaseAsset;
  setupSha256: string;
  portableSha256: string;
  hashesFromRelease: boolean;
  source: "github" | "fallback";
};

const REPO = "MatthewBento/mayhem-notes";
const RELEASES_URL = `https://github.com/${REPO}/releases`;
const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

export const FALLBACK_RELEASE: ReleaseInfo = {
  tag: "v0.3.1",
  version: "0.3.1",
  publishedAt: "2026-12-22T19:55:41Z",
  publishedLabel: "Dec 22, 2026",
  releaseUrl: `${RELEASES_URL}/tag/v0.3.1`,
  setup: {
    name: "MayhemNotes-Setup-0.3.1.exe",
    size: 113670613,
    sizeLabel: "108.4 MiB",
    url: `${RELEASES_URL}/download/v0.3.1/MayhemNotes-Setup-0.3.1.exe`,
  },
  portable: {
    name: "MayhemNotes-Portable-0.3.1.exe",
    size: 113463764,
    sizeLabel: "108.2 MiB",
    url: `${RELEASES_URL}/download/v0.3.1/MayhemNotes-Portable-0.3.1.exe`,
  },
  setupSha256:
    "29bcf786aeb311f1a0fbe77cf7d6e199869b3cd28e91a8be1f441fd4d7b48b78",
  portableSha256:
    "60d7700fb65c838d24f293cf83f3ed732da705ce80c52b9eb8df6efbfc7b44c9",
  hashesFromRelease: false,
  source: "fallback",
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${mb.toFixed(1)} MiB`;
  if (mb >= 1) return `${mb.toFixed(2)} MiB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KiB`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

type Asset = { name: string; size: number; browser_download_url: string; digest?: string | null };
type Published = {
  tag_name: string;
  published_at: string;
  draft: boolean;
  prerelease: boolean;
  body?: string;
  assets: Asset[];
};

function noteHash(body: string, name: string) {
  const lines = body.split(/\r?\n/).map(line => line.replace(/[`*|]/g, " ").trim());
  const matches = lines.filter(line => line.split(/[\s:]+/)[0] === name);
  if (matches.length !== 1) return;
  return matches[0].slice(name.length).match(/^[\s:]+(?:sha-?256[\s:]+)?([a-f\d]{64})$/i)?.[1];
}

export function parseRelease(data: Published): ReleaseInfo {
  const { tag_name: tag, published_at: publishedAt } = data;
  if (data.draft !== false || data.prerelease !== false || !/^v\d+\.\d+\.\d+$/.test(tag)
      || !Number.isFinite(Date.parse(publishedAt)) || !Array.isArray(data.assets)) return FALLBACK_RELEASE;
  const version = tag.slice(1);
  function read(kind: "Setup" | "Portable") {
    const name = `MayhemNotes-${kind}-${version}.exe`;
    const url = `${RELEASES_URL}/download/${tag}/${name}`;
    const matches = data.assets.filter(asset => asset?.name === name);
    if (matches.length !== 1) return;
    const { size, browser_download_url, digest } = matches[0];
    if (browser_download_url !== url || !Number.isSafeInteger(size) || size <= 0) return;
    const hash = digest == null ? noteHash(data.body ?? "", name)
      : digest.match(/^sha256:([a-f\d]{64})$/i)?.[1];
    if (!hash) return;
    return { asset: { name, url, size, sizeLabel: formatBytes(size) }, hash: hash.toLowerCase() };
  }
  const setup = read("Setup");
  const portable = read("Portable");
  if (!setup || !portable || setup.hash === portable.hash) return FALLBACK_RELEASE;
  return {
    tag, version, publishedAt, publishedLabel: formatDate(publishedAt),
    releaseUrl: `${RELEASES_URL}/tag/${tag}`,
    setup: setup.asset, portable: portable.asset,
    setupSha256: setup.hash, portableSha256: portable.hash,
    hashesFromRelease: true, source: "github",
  };
}

export async function getLatestRelease(): Promise<ReleaseInfo> {
  try {
    const response = await fetch(LATEST_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "mayhemnotes-site",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 1800 },
    });

    if (!response.ok) {
      return FALLBACK_RELEASE;
    }

    return parseRelease(await response.json());
  } catch {
    return FALLBACK_RELEASE;
  }
}

export const GITHUB_REPO_URL = `https://github.com/${REPO}`;
export const GITHUB_RELEASES_URL = RELEASES_URL;
export const GITHUB_ISSUES_URL = `https://github.com/${REPO}/issues`;
