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
  setup: ReleaseAsset | null;
  portable: ReleaseAsset;
  setupSha256: string | null;
  portableSha256: string;
  hashesFromRelease: boolean;
  source: "github" | "fallback";
};

const REPO = "MatthewBento/mayhem-notes";
const RELEASES_URL = `https://github.com/${REPO}/releases`;
const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;

export const FALLBACK_RELEASE: ReleaseInfo = {
  tag: "v0.6.6",
  version: "0.6.6",
  publishedAt: "2026-12-24T14:46:17Z",
  publishedLabel: "Dec 24, 2026",
  releaseUrl: `${RELEASES_URL}/tag/v0.6.6`,
  setup: null,
  portable: {
    name: "MayhemNotes-Portable-0.6.6.exe",
    size: 91337340,
    sizeLabel: "87.1 MiB",
    url: `${RELEASES_URL}/download/v0.6.6/MayhemNotes-Portable-0.6.6.exe`,
  },
  setupSha256: null,
  portableSha256:
    "17887ec7f9b3577862044e39cdd944f9d0e324aff847f33dfd4d43cd7bc96f93",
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
  const exeNames = data.assets
    .map(asset => asset?.name)
    .filter((name): name is string => typeof name === "string" && /^MayhemNotes-(Setup|Portable)-/.test(name));
  if (exeNames.length > 0 && new Set(exeNames).size !== exeNames.length) return FALLBACK_RELEASE;
  const version = tag.slice(1);
  function read(kind: "Setup" | "Portable") {
    // Accept both MayhemNotes-<Kind>-<version>.exe and build-suffixed
    // MayhemNotes-<Kind>-<version>-<commit>.exe names.
    const pattern = new RegExp(`^MayhemNotes-${kind}-${version.replace(/\./g, "\\.")}(?:-[0-9a-f]{7,40})?\.exe$`);
    const candidates = data.assets.filter(asset => typeof asset?.name === "string" && pattern.test(asset.name));
    if (candidates.length !== 1) return;
    const name = candidates[0].name;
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
  if (!portable || (setup && setup.hash === portable.hash)) return FALLBACK_RELEASE;
  return {
    tag, version, publishedAt, publishedLabel: formatDate(publishedAt),
    releaseUrl: `${RELEASES_URL}/tag/${tag}`,
    setup: setup?.asset ?? null, portable: portable.asset,
    setupSha256: setup?.hash ?? null, portableSha256: portable.hash,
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
