"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReleaseInfo } from "@/lib/release";
import {
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  GitHubIcon,
  MenuIcon,
} from "@/components/icons";

type Shot = {
  src: string;
  label: string;
  alt: string;
  caption: string;
};

const SHOTS = {
  leaderboards: {
    src: "/screenshots/leaderboards-080.png",
    label: "Leaderboards",
    alt: "Mayhem Notes 0.8.0 Leaderboards showing ARAM Mayhem champion tiers and win rates",
    caption: "Live ARAM Mayhem tier lists for Champions, Augments, Items, and Builds",
  },
  players: {
    src: "/screenshots/players-080.png",
    label: "Live Game",
    alt: "Mayhem Notes 0.8.0 Live Game Players lobby with likely duo portrait chips and avoid buttons",
    caption: "Lobby scout with visual likely-duo portrait chips, ranks, and avoid alerts",
  },
  funBuilds: {
    src: "/screenshots/fun-builds-080.png",
    label: "Fun Builds",
    alt: "Mayhem Notes 0.8.0 Fun Builds with structured mechanics and augment icons",
    caption: "62 audited Mayhem builds with structured mechanics and play patterns",
  },
  history: {
    src: "/screenshots/history-080.png",
    label: "History",
    alt: "Mayhem Notes 0.8.0 Match History showing KDA, win/loss stats, and item icons",
    caption: "Local match history with full KDA, item builds, and augment tracking",
  },
} as const;

type ShotKey = keyof typeof SHOTS;
const SHOT_KEYS: ShotKey[] = ["leaderboards", "players", "funBuilds", "history"];

type LandingProps = {
  release: ReleaseInfo;
  githubUrl: string;
  releasesUrl: string;
  issuesUrl: string;
};

function BrandMark({ size = "md" }: { size?: "md" | "sm" }) {
  const px = size === "sm" ? 28 : 32;
  return (
    <span className={`brand-mark brand-mark-${size}`} aria-hidden="true">
      <img src="/icon.png" alt="" width={px} height={px} />
    </span>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.2 6.8M2.5 13.5l4.3-4.3" />
    </svg>
  );
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    const focused = document.activeElement;
    (document.querySelector("dialog[open]") ?? document.body).appendChild(area);
    try {
      area.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
      if (focused instanceof HTMLElement) focused.focus();
    }
  }
}

function Gallery({ onOpen }: { onOpen: (shot: Shot) => void }) {
  const [view, setView] = useState<ShotKey>("leaderboards");
  const active = SHOTS[view];
  return (
    <div className="hero-stage">
      <div className="showcase-frame">
        <div className="showcase-bar">
          <div className="views" role="tablist" aria-label="App screenshots">
            {SHOT_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => setView(key)}
              >
                {SHOTS[key].label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="showcase-expand"
            onClick={() => onOpen(active)}
            aria-label={`View full screenshot: ${active.alt}`}
            title="View full screenshot"
          >
            <ExpandIcon />
            <span>Full size</span>
          </button>
        </div>
        <button
          type="button"
          className="shot hero-shot"
          onClick={() => onOpen(active)}
          aria-label={`View full screenshot: ${active.alt}`}
        >
          <img
            key={active.src}
            src={active.src}
            alt={active.alt}
            width={2560}
            height={1600}
            className="hero-shot-img"
          />
        </button>
        <div className="showcase-foot">
          <span>{active.caption}</span>
        </div>
      </div>
    </div>
  );
}

export function Landing({ release, githubUrl, releasesUrl, issuesUrl }: LandingProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightbox, setLightbox] = useState<Shot | null>(null);
  const [lightboxClosing, setLightboxClosing] = useState(false);
  const [shaOpen, setShaOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const shaTitleId = useId();
  const lightboxTitleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const dialog = useRef<HTMLDialogElement>(null);
  const [feedback, setFeedback] = useState("");
  const powershell = `Get-FileHash .\\${release.portable.name} -Algorithm SHA256`;
  const powershellSetup = release.setup
    ? `Get-FileHash .\\${release.setup.name} -Algorithm SHA256`
    : "";

  const openLightbox = useCallback((shot: Shot) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setLightboxClosing(false);
    setLightbox(shot);
  }, []);

  const closeLightbox = useCallback(() => {
    if (!lightbox || lightboxClosing) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setLightbox(null);
      setLightboxClosing(false);
      return;
    }
    setLightboxClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setLightbox(null);
      setLightboxClosing(false);
      closeTimerRef.current = null;
    }, 170);
  }, [lightbox, lightboxClosing]);

  const closeOverlays = useCallback(() => {
    if (lightbox) closeLightbox();
    setShaOpen(false);
    setMenuOpen(false);
  }, [lightbox, closeLightbox]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeOverlays();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeOverlays]);

  useEffect(() => {
    const locked = Boolean(lightbox || shaOpen || menuOpen);
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightbox, shaOpen, menuOpen]);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    const trigger = document.activeElement;
    setFeedback("");
    if (!modal.open) modal.showModal();
    closeBtnRef.current?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = modal.querySelectorAll<HTMLElement>("button, a[href], [tabindex='0']");
      const first = items[0], last = items[items.length - 1];
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    modal.addEventListener("keydown", trap);
    return () => {
      modal.removeEventListener("keydown", trap);
      if (modal.open) modal.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [lightbox, shaOpen]);

  const onCopy = async (key: string, value: string) => {
    const ok = await copyText(value);
    setFeedback(ok ? "Copied to clipboard." : "Copy failed. Select the text and copy manually.");
    if (ok) {
      setCopied(key);
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1600);
    }
  };

  const setupLabel = `Download for Windows`;
  const portableLabel = `Portable (.exe)`;
  const hasSetup = release.setup != null;
  const primaryDownload = release.setup ?? release.portable;
  const primaryLabel = hasSetup ? setupLabel : portableLabel;

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="nav">
        <div className="wrap nav-in">
          <a className="brand" href="#top">
            <BrandMark />
            <span>Mayhem Notes</span>
          </a>
          <nav className="links" aria-label="Primary">
            <a href="#features">Features</a>
            <a href="#trust">Trust &amp; FAQ</a>
            <a className="gh" href={githubUrl} target="_blank" rel="noreferrer">
              <GitHubIcon />
              GitHub
            </a>
          </nav>
          <div className="nav-actions">
            <a className="btn btn-sm btn-primary nav-dl" href={primaryDownload.url}>
              <DownloadIcon />
              <span className="nav-dl-label">Download</span>
            </a>
            <button
              type="button"
              className="menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="mobile-nav" id="mobile-nav">
            <a href="#features" onClick={() => setMenuOpen(false)}>
              Features
            </a>
            <a href="#trust" onClick={() => setMenuOpen(false)}>
              Trust &amp; FAQ
            </a>
            <a href={githubUrl} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={release.portable.url}>Portable (.exe)</a>
          </div>
        ) : null}
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="wrap hero-in">
            <div className="hero-copy">
              <a className="pill" href={release.releaseUrl}>
                <span className="dot" />
                {release.source === "fallback" ? "Saved release · " : ""}{release.tag} · Release notes ↗
              </a>
              <h1>Know what to build.<br /><em>Pick your augment.</em></h1>
              <p className="sub">A free Windows companion for ARAM Mayhem and Summoner&apos;s Rift. Live leaderboards, builds, augments, and lobby scouting right next to champ select.</p>
              <div className="ctas">
                <a className="btn btn-lg btn-primary" href={primaryDownload.url}>
                  <DownloadIcon />
                  {primaryLabel}
                </a>
                {hasSetup ? (
                  <a className="btn btn-lg btn-ghost" href={release.portable.url}>
                    {portableLabel}
                  </a>
                ) : (
                  <a className="btn btn-lg btn-ghost" href={release.releaseUrl}>
                    Release notes ↗
                  </a>
                )}
              </div>
              <div className="meta meta-tidy" aria-label="Download details">
                <span>Windows 10/11</span>
                <i />
                <span>
                  {hasSetup
                    ? `Setup ${release.setup!.sizeLabel} · Portable ${release.portable.sizeLabel}`
                    : `Portable ${release.portable.sizeLabel}`}
                </span>
                <i />
                <button type="button" className="meta-link" onClick={() => setShaOpen(true)}>
                  SHA-256
                </button>
              </div>
              {release.source === "fallback" && (
                <p className="dl-meta">
                  Latest release unavailable. Showing saved downloads from {release.publishedLabel}.{" "}
                  <a href={releasesUrl}>Check GitHub</a>
                </p>
              )}
            </div>
            <Gallery onOpen={openLightbox} />
          </div>
        </section>

        <section className="overview" id="features" aria-label="Features">
          <div className="wrap highlights highlights-4">
            <div>
              <h2>Leaderboards</h2>
              <p>Live ARAM Mayhem rankings for Champions, Augments, Items, and Builds with tiers, win rates, and pick rates.</p>
            </div>
            <div>
              <h2>Live Game</h2>
              <p>Spots champ select and your match automatically. Builds, runes, spells, augment grades, likely duo chips, and avoid alerts.</p>
            </div>
            <div>
              <h2>Fun Builds</h2>
              <p>62 audited Mayhem builds with structured mechanics, play patterns, and live augment and item icons.</p>
            </div>
            <div>
              <h2>History &amp; Overlay</h2>
              <p>Local match history with full KDA, items, and augments, plus an in-game overlay that hides when you tab out of League.</p>
            </div>
          </div>
          <div className="wrap release-highlights">
            <div className="eyebrow">What&apos;s new</div>
            <h2>In {release.tag}</h2>
            <ul className="release-notes">
              <li>
                <strong>Leaderboards</strong> — New section ranking ARAM Mayhem Champions, Augments, Items, and Builds best to worst with live auto-refreshing data.
              </li>
              <li>
                <strong>Likely duo revamp</strong> — Visual linked champion portrait chips with games-together badges for both teams in Live Game &gt; Players.
              </li>
              <li>
                <strong>Fun Builds overhaul</strong> — Audited and rewrote all 62 builds against live Mayhem rules in a clean Hook / How it works / Play pattern format.
              </li>
              <li>
                <strong>UI &amp; Skins polish</strong> — Item icons for component order, fixed Live header height, shimmer loading skeletons and smooth fullscreen viewer for Skins.
              </li>
            </ul>
            <p>
              <a href={release.releaseUrl} target="_blank" rel="noreferrer">
                Full release notes on GitHub ↗
              </a>
            </p>
          </div>
        </section>

        <section className="trust" id="trust">
          <div className="wrap">
            <div className="trust-head">
              <div className="eyebrow">Trust</div>
              <h2>Know what you&apos;re installing.</h2>
            </div>
            <div className="trust-grid">
              <div className="t-item">
                <div className="t-ic">
                  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m7 6-4 4 4 4M13 6l4 4-4 4" />
                  </svg>
                </div>
                <div>
                  <h4>Open source on GitHub</h4>
                  <p>
                    MIT licensed.{" "}
                    <a href={githubUrl} target="_blank" rel="noreferrer">
                      Read the code
                    </a>{" "}
                    or build it yourself.
                  </p>
                </div>
              </div>
              <div className="t-item">
                <div className="t-ic">
                  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
                    <circle cx="10" cy="10" r="2.2" />
                    <path d="M3.5 16.5 16.5 3.5" />
                  </svg>
                </div>
                <div>
                  <h4>No ads, no telemetry</h4>
                  <p>No account, no tracking, no sign-up.</p>
                </div>
              </div>
              <div className="t-item">
                <div className="t-ic">
                  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
                    <path d="M2.5 7h15" />
                    <path d="M5 5.3h.01M7 5.3h.01" />
                  </svg>
                </div>
                <div>
                  <h4>Windows SmartScreen</h4>
                  <p>The app is unsigned, so Windows may warn you the first time you run it.</p>
                </div>
              </div>
              <div className="t-item">
                <div className="t-ic">
                  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M10 2.5 16.5 5v4.6c0 3.8-2.6 6.6-6.5 7.9-3.9-1.3-6.5-4.1-6.5-7.9V5L10 2.5z" />
                    <path d="m7.4 10 1.8 1.8 3.5-3.6" />
                  </svg>
                </div>
                <div>
                  <h4>Read-only by default</h4>
                  <p>League client imports are opt-in. No memory reading, no auto-pick or ban.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="faq" id="faq">
          <div className="wrap faq-in">
            <div className="faq-head">
              <div className="eyebrow">FAQ</div>
              <h2>Quick answers</h2>
              <p>
                Something else? Open an issue on{" "}
                <a href={issuesUrl} target="_blank" rel="noreferrer">
                  GitHub
                </a>
                .
              </p>
            </div>
            <div className="faq-list">
              <div className="q">
                <h4>Why does Windows show an unknown publisher?</h4>
                <p>
                  Mayhem Notes is a small indie app and isn&apos;t code-signed. You can check your download against its{" "}
                  <button type="button" className="inline-link" onClick={() => setShaOpen(true)}>SHA-256 checksum</button>.
                </p>
              </div>
              <div className="q">
                <h4>What happens when a new patch comes out?</h4>
                <p>
                  Leaderboards and stats refresh automatically when you launch the app and every 45 minutes in the background.
                </p>
              </div>
              <div className="q">
                <h4>Can this get my account banned?</h4>
                <p>
                  It reads Riot&apos;s local client and never touches game memory. It won&apos;t pick, ban,
                  lock in or ready up, and it won&apos;t change your runes or items unless you turn imports on.
                </p>
              </div>
              <div className="q">
                <h4>The overlay doesn&apos;t show up in game.</h4>
                <p>Set League to Borderless or Windowed. Exclusive fullscreen hides overlays.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="cta-band" id="download">
          <div className="wrap cta-in">
            <div>
              <h2>Try it in your next Mayhem game.</h2>
              <p>
                Free, no account. {release.tag}
                {hasSetup ? ` · Setup ${release.setup!.sizeLabel}` : ""} · Portable{" "}
                {release.portable.sizeLabel}
              </p>
            </div>
            <div className="ctas">
              <a className="btn btn-lg btn-primary" href={primaryDownload.url}>
                <DownloadIcon />
                {primaryLabel}
              </a>
              {hasSetup ? (
                <a className="btn btn-lg btn-ghost" href={release.portable.url}>
                  {portableLabel}
                </a>
              ) : (
                <a className="btn btn-lg btn-ghost" href={release.releaseUrl}>
                  Release notes ↗
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-brand">
              <a className="brand" href="#top">
                <BrandMark />
                <span>Mayhem Notes</span>
              </a>
              <p>Builds and augment notes for League of Legends.</p>
            </div>
            <div className="foot-links">
              <a href="#features">Features</a>
              <a href="#trust">Trust &amp; FAQ</a>
              <a href={githubUrl} target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href={releasesUrl} target="_blank" rel="noreferrer">
                Releases
              </a>
            </div>
          </div>
          <div className="credits">
            <span className="mono">Data from</span>
            <a href="https://arammayhem.com/" target="_blank" rel="noreferrer">
              arammayhem.com
            </a>
            <a href="https://op.gg/" target="_blank" rel="noreferrer">
              OP.GG
            </a>
            <a href="https://u.gg/" target="_blank" rel="noreferrer">
              U.GG
            </a>
            <a href="https://ddragon.leagueoflegends.com/" target="_blank" rel="noreferrer">
              Riot Data Dragon
            </a>
          </div>
          <p className="legal">
            Mayhem Notes isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions
            of Riot Games or anyone officially involved in producing or managing Riot Games properties.
            Riot Games, and all associated properties are trademarks or registered trademarks of Riot
            Games, Inc.
          </p>
        </div>
      </footer>

      {lightbox ? (
        <dialog
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault();
            closeLightbox();
          }}
          className={`overlay overlay-animated${lightboxClosing ? " is-closing" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={lightboxTitleId}
          onClick={closeLightbox}
        >
          <div
            className={`lightbox lightbox-animated${lightboxClosing ? " is-closing" : ""}`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="overlay-bar">
              <div>
                <p className="lightbox-kicker">{lightbox.label}</p>
                <p id={lightboxTitleId}>{lightbox.caption}</p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="icon-btn"
                onClick={closeLightbox}
                aria-label="Close screenshot"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="lightbox-scroll" tabIndex={0}>
              <img src={lightbox.src} alt={lightbox.alt} />
            </div>
            <p className="lightbox-hint">Press Esc or click outside to close.</p>
          </div>
        </dialog>
      ) : null}

      {shaOpen ? (
        <dialog
          ref={dialog}
          onCancel={closeOverlays}
          className="overlay overlay-animated"
          role="dialog"
          aria-modal="true"
          aria-labelledby={shaTitleId}
          onClick={() => setShaOpen(false)}
        >
          <div className="modal lightbox-animated" onClick={(event) => event.stopPropagation()}>
            <div className="overlay-bar">
              <div>
                <p className="eyebrow">Verify the download</p>
                <h2 id={shaTitleId}>SHA-256 checksums</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="icon-btn"
                onClick={() => setShaOpen(false)}
                aria-label="Close checksums"
              >
                <CloseIcon />
              </button>
            </div>
            <p className="modal-lead">
              {release.tag} · published {release.publishedLabel}. Open PowerShell in your download folder, run the command for your file, and compare the hash.
            </p>

            {hasSetup ? (
              <HashRow
                label="Setup"
                fileName={release.setup!.name}
                hash={release.setupSha256 ?? ""}
                copied={copied === "setup"}
                onCopy={() => onCopy("setup", release.setupSha256!)}
              />
            ) : null}
            <HashRow
              label="Portable"
              fileName={release.portable.name}
              hash={release.portableSha256}
              copied={copied === "portable"}
              onCopy={() => onCopy("portable", release.portableSha256)}
            />

            {[
              ...(hasSetup ? [["Setup", powershellSetup] as const] : []),
              ["Portable", powershell] as const,
            ].map(([label, command]) => (
              <div className="cmd-block" key={label}>
                <div className="cmd-head">
                  <span>PowerShell · {label}</span>
                  <button type="button" className="copy-btn" aria-label={`Copy ${label} command`} onClick={() => onCopy(label, command)}>
                    <CopyIcon />{copied === label ? "Copied" : "Copy"}
                  </button>
                </div>
                <code>{command}</code>
              </div>
            ))}
            <p role="status">{feedback}</p>
            <a className="release-link" href={release.releaseUrl} target="_blank" rel="noreferrer">
              Open the {release.tag} GitHub Release
            </a>
          </div>
        </dialog>
      ) : null}
    </>
  );
}

function HashRow({
  label,
  fileName,
  hash,
  copied,
  onCopy,
}: {
  label: string;
  fileName: string;
  hash: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="hash-row">
      <div className="hash-meta">
        <strong>{label}</strong>
        <span>{fileName}</span>
      </div>
      <div className="hash-value">
        <code>{hash}</code>
        <button type="button" className="copy-btn" onClick={onCopy} aria-label={`Copy ${label} SHA-256`}>
          <CopyIcon />{copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
