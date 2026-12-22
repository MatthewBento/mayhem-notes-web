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
    sizeLabel: "108.4 MB",
    url: `${RELEASES_URL}/download/v0.3.1/MayhemNotes-Setup-0.3.1.exe`,
  },
  portable: {
    name: "MayhemNotes-Portable-0.3.1.exe",
    size: 113463764,
    sizeLabel: "108.2 MB",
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
  if (mb >= 10) return `${mb.toFixed(1)} MB`;
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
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

function pickAsset(
  assets: Array<{ name?: string; size?: number; browser_download_url?: string }>,
  pattern: RegExp,
): ReleaseAsset | null {
  const match = assets.find((asset) => pattern.test(asset.name ?? ""));
  if (!match?.name || !match.browser_download_url) return null;
  const size = typeof match.size === "number" ? match.size : 0;
  return {
    name: match.name,
    size,
    sizeLabel: formatBytes(size),
    url: match.browser_download_url,
  };
}

function extractSha(body: string, fileName: string, kind: "setup" | "portable"): string | null {
  if (!body) return null;
  const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const named = new RegExp(`${escaped}[^\\n]{0,240}?([a-fA-F0-9]{64})`, "i");
  const namedMatch = body.match(named);
  if (namedMatch?.[1]) return namedMatch[1].toLowerCase();

  const kindPattern =
    kind === "setup"
      ? /(?:setup|installer)[^\n]{0,240}?([a-fA-F0-9]{64})/i
      : /portable[^\n]{0,240}?([a-fA-F0-9]{64})/i;
  const kindMatch = body.match(kindPattern);
  if (kindMatch?.[1]) return kindMatch[1].toLowerCase();

  const hashes = body.match(/\b[a-fA-F0-9]{64}\b/g) ?? [];
  const picked = kind === "setup" ? hashes[0] : hashes[1];
  if (picked) {
    return picked.toLowerCase();
  }
  return null;
}

export async function getLatestRelease(): Promise<ReleaseInfo> {
  try {
    const response = await fetch(LATEST_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "mayhemnotes-site",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      next: { revalidate: 1800 },
    });

    if (!response.ok) {
      return FALLBACK_RELEASE;
    }

    const data = (await response.json()) as {
      tag_name?: string;
      published_at?: string;
      html_url?: string;
      body?: string;
      assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
    };

    const tag = data.tag_name?.trim() || FALLBACK_RELEASE.tag;
    const version = tag.replace(/^v/i, "");
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const setup = pickAsset(assets, /setup.*\.exe$/i) ?? FALLBACK_RELEASE.setup;
    const portable =
      pickAsset(assets, /portable.*\.exe$/i) ?? FALLBACK_RELEASE.portable;

    const parsedSetup = extractSha(data.body ?? "", setup.name, "setup");
    const parsedPortable = extractSha(data.body ?? "", portable.name, "portable");
    const useFallbackHashes = tag === FALLBACK_RELEASE.tag;
    const setupSha256 =
      parsedSetup ?? (useFallbackHashes ? FALLBACK_RELEASE.setupSha256 : "");
    const portableSha256 =
      parsedPortable ?? (useFallbackHashes ? FALLBACK_RELEASE.portableSha256 : "");

    return {
      tag,
      version,
      publishedAt: data.published_at || FALLBACK_RELEASE.publishedAt,
      publishedLabel: formatDate(data.published_at || FALLBACK_RELEASE.publishedAt),
      releaseUrl: data.html_url || `${RELEASES_URL}/tag/${tag}`,
      setup,
      portable,
      setupSha256,
      portableSha256,
      hashesFromRelease: Boolean(parsedSetup && parsedPortable),
      source: "github",
    };
  } catch {
    return FALLBACK_RELEASE;
  }
}

export const GITHUB_REPO_URL = `https://github.com/${REPO}`;
export const GITHUB_RELEASES_URL = RELEASES_URL;
export const GITHUB_ISSUES_URL = `https://github.com/${REPO}/issues`;
