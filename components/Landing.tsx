"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReleaseInfo } from "@/lib/release";
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  GitHubIcon,
  MenuIcon,
} from "@/components/icons";

type Shot = {
  src: string;
  alt: string;
};

const SHOTS = {
  mayhem: {
    src: "/live_game_aram_mayhem_singed.png",
    alt: "Mayhem Notes live game guide for Singed in ARAM Mayhem",
  },
  rift: {
    src: "/live_game_sr_master_yi.png",
    alt: "Mayhem Notes live game guide for Master Yi on Summoner's Rift",
  },
  settings: {
    src: "/settings_tab.png",
    alt: "Mayhem Notes Settings tab with League client writes switched off",
  },
} as const;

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

function ShotButton({
  shot,
  className,
  onOpen,
}: {
  shot: Shot;
  className?: string;
  onOpen: (shot: Shot) => void;
}) {
  return (
    <button
      type="button"
      className={`shot ${className ?? ""}`}
      onClick={() => onOpen(shot)}
      aria-label={`View full screenshot: ${shot.alt}`}
    >
      <img src={shot.src} alt={shot.alt} width={1362} height={882} />
    </button>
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
  const [view, setView] = useState<keyof typeof SHOTS>("mayhem");
  return (
    <div className="hero-stage">
      <div className="views" role="group" aria-label="App screenshots">
        {(["mayhem", "rift", "settings"] as const).map((key, i) => (
          <button key={key} aria-pressed={view === key} onClick={() => setView(key)}>
            {["ARAM Mayhem", "Rift", "Settings"][i]}
          </button>
        ))}
      </div>
      <ShotButton shot={SHOTS[view]} className="hero-shot" onOpen={onOpen} />
      <button className="expand" onClick={() => onOpen(SHOTS[view])}>⤢ View full screenshot</button>
    </div>
  );
}

export function Landing({ release, githubUrl, releasesUrl, issuesUrl }: LandingProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightbox, setLightbox] = useState<Shot | null>(null);
  const [shaOpen, setShaOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const shaTitleId = useId();
  const lightboxTitleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const dialog = useRef<HTMLDialogElement>(null);
  const [feedback, setFeedback] = useState("");
  const powershell = `Get-FileHash .\\${release.portable.name} -Algorithm SHA256`;
  const powershellSetup = `Get-FileHash .\\${release.setup.name} -Algorithm SHA256`;

  const closeOverlays = useCallback(() => {
    setLightbox(null);
    setShaOpen(false);
    setMenuOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeOverlays();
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
    modal.showModal();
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
      modal.close();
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

  const setupLabel = `Download for Windows (Setup)`;
  const portableLabel = `Portable (.exe)`;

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
            <a href="#modes">Modes</a>
            <a href="#trust">Trust &amp; FAQ</a>
            <a className="gh" href={githubUrl} target="_blank" rel="noreferrer">
              <GitHubIcon />
              GitHub
            </a>
          </nav>
          <div className="nav-actions">
            <a className="btn btn-sm btn-primary nav-dl" href={release.setup.url}>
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
            <a href="#modes" onClick={() => setMenuOpen(false)}>
              Modes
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
              <p className="sub">Follow live builds for ARAM and Summoner&apos;s Rift. In ARAM Mayhem, match your augments to a Fun Build.</p>
              <div className="ctas">
                <a className="btn btn-lg btn-primary" href={release.setup.url}>
                  <DownloadIcon />
                  {setupLabel}
                </a>
                <a className="btn btn-lg btn-ghost" href={release.portable.url}>
                  {portableLabel}
                </a>
              </div>
              <ul className="dl-meta" aria-label="Download options">
                <li>
                  <strong>Setup</strong> · {release.setup.sizeLabel} · Recommended installer
                </li>
                <li>
                  <strong>Portable</strong> · {release.portable.sizeLabel} · Run without installing
                </li>
              </ul>
              <div className="meta">
                <span>Windows 10/11</span><i />
                <button type="button" className="meta-link" onClick={() => setShaOpen(true)}>
                  Verify download (SHA-256)
                </button>
              </div>
              {release.source === "fallback" && <p className="dl-meta">Latest release unavailable. Showing saved downloads from {release.publishedLabel}. <a href={releasesUrl}>Check GitHub</a></p>}
            </div>
            <Gallery onOpen={setLightbox} />
          </div>
        </section>

        <section className="overview" id="features" aria-label="Features">
          <div className="wrap highlights">
            <div><h2>Live build path</h2><p>Go from starter items to your final six, with your next skill point highlighted.</p></div>
            <div><h2>Augment notes</h2><p>See which augments work with your champion’s Fun Builds in Mayhem.</p></div>
            <div><h2>Optional imports</h2><p>Choose whether to import runes, spells or item sets. All three start off.</p></div>
          </div>
        </section>
        <section className="modes" id="modes">
          <div className="wrap">
            <div className="sec-head">
              <div className="eyebrow">Game modes</div>
              <h2>Mayhem, ARAM and Summoner’s Rift</h2>
              <p>It detects your match and only shows builds for that mode.</p>
            </div>

            <div className="rows">
              <article className="row">
                <div className="row-copy">
                  <div className="eyebrow">
                    <span className="mono">01</span>ARAM Mayhem
                  </div>
                  <h3>Fun Builds for your augments.</h3>
                  <p>
                    Pick a Fun Build for your champion, see which augments it uses, and follow its Final Build and skill order.
                  </p>
                  <ul>
                    <li>
                      <CheckIcon />
                      <span>Standard and Fun Builds from arammayhem.com</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Key augments marked on each Fun Build</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Six-item Final Build, plus other Fun Builds to swap to</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Augment notes right under the cards</span>
                    </li>
                  </ul>
                </div>
                <div className="row-media">
                  <ShotButton shot={SHOTS.mayhem} onOpen={setLightbox} />
                </div>
              </article>

              <article className="row flip">
                <div className="row-copy">
                  <div className="eyebrow">
                    <span className="mono">02</span>Summoner&apos;s Rift &amp; ARAM
                  </div>
                  <h3>Standard builds, kept separate.</h3>
                  <p>
                    Rift and standard ARAM use OP.GG builds, with U.GG as the backup. Rift builds never show up in ARAM.
                  </p>
                  <ul>
                    <li>
                      <CheckIcon />
                      <span>Start items, situational items, and a 6-slot Final Build</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Runes, summoner spells, and shards</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Skill order from level 1 to 18, with your next point marked</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Lobby roster under Players</span>
                    </li>
                  </ul>
                </div>
                <div className="row-media">
                  <ShotButton shot={SHOTS.rift} onOpen={setLightbox} />
                </div>
              </article>

              <article className="row">
                <div className="row-copy">
                  <div className="eyebrow">
                    <span className="mono">03</span>Opt-in &amp; lightweight
                  </div>
                  <h3>Nothing changes unless you say so.</h3>
                  <p>
                    Rune, spell, and item set imports start off. Turn on only what you want. Your own pages and sets are never deleted.
                  </p>
                  <ul>
                    <li>
                      <CheckIcon />
                      <span>League client writes are off by default</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Shows whether the League client is connected</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>No account required</span>
                    </li>
                    <li>
                      <CheckIcon />
                      <span>Lives in the tray. Ctrl+Shift+M opens it</span>
                    </li>
                  </ul>
                </div>
                <div className="row-media">
                  <ShotButton shot={SHOTS.settings} onOpen={setLightbox} />
                </div>
              </article>
            </div>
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
                  <p>Windows may warn about unsigned builds. Verify your file before opening it.</p>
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
                  Mayhem Notes is unsigned. Download from the official GitHub release and compare the file’s{" "}
                  <button type="button" className="inline-link" onClick={() => setShaOpen(true)}>SHA-256 checksum</button>.
                  If it differs, don’t run the file. A match confirms file integrity, not safety.
                </p>
              </div>
              <div className="q">
                <h4>What happens when a new patch comes out?</h4>
                <p>
                  Stats refresh at launch and every 24 hours. The dot by the patch turns gold
                  when a newer patch is out.
                </p>
              </div>
              <div className="q">
                <h4>Can this get my account banned?</h4>
                <p>
                  It reads Riot&apos;s local client APIs and never touches game memory. It won&apos;t
                  pick, ban, lock in, or ready up, and client writes stay off until you turn them on.
                  No third-party tool can promise more than that.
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
                Free, no account. {release.tag} · Setup {release.setup.sizeLabel} · Portable{" "}
                {release.portable.sizeLabel}. Close older copies from the tray first.
              </p>
            </div>
            <div className="ctas">
              <a className="btn btn-lg btn-primary" href={release.setup.url}>
                <DownloadIcon />
                {setupLabel}
              </a>
              <a className="btn btn-lg btn-ghost" href={release.portable.url}>
                {portableLabel}
              </a>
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
              <p>League builds and augment notes for Windows.</p>
            </div>
            <div className="foot-links">
              <a href="#features">Features</a>
              <a href="#modes">Modes</a>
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
        <dialog ref={dialog} onCancel={closeOverlays}
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby={lightboxTitleId}
          onClick={() => setLightbox(null)}
        >
          <div className="lightbox" onClick={(event) => event.stopPropagation()}>
            <div className="overlay-bar">
              <p id={lightboxTitleId}>{lightbox.alt}</p>
              <button
                ref={closeBtnRef}
                type="button"
                className="icon-btn"
                onClick={() => setLightbox(null)}
                aria-label="Close screenshot"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="lightbox-scroll" tabIndex={0}>
              <img src={lightbox.src} alt={lightbox.alt} />
            </div>
            <p className="lightbox-hint">Scroll or pinch to zoom in.</p>
          </div>
        </dialog>
      ) : null}

      {shaOpen ? (
        <dialog ref={dialog} onCancel={closeOverlays}
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby={shaTitleId}
          onClick={() => setShaOpen(false)}
        >
          <div className="modal" onClick={(event) => event.stopPropagation()}>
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
              {release.tag} · published {release.publishedLabel}. Open PowerShell in your download folder. Run the command for your file and compare the hash. If it differs, do not run the file.
            </p>

            <HashRow
              label="Setup"
              fileName={release.setup.name}
              hash={release.setupSha256}
              copied={copied === "setup"}
              onCopy={() => onCopy("setup", release.setupSha256)}
            />
            <HashRow
              label="Portable"
              fileName={release.portable.name}
              hash={release.portableSha256}
              copied={copied === "portable"}
              onCopy={() => onCopy("portable", release.portableSha256)}
            />

            {[["Setup", powershellSetup], ["Portable", powershell]].map(([label, command]) => (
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
        <span className="mono">{fileName}</span>
      </div>
      <div className="hash-value">
        <code>{hash || "See the GitHub Release for this version’s checksum."}</code>
        {hash ? (
          <button type="button" className="copy-btn" aria-label={`Copy ${label} checksum`} onClick={onCopy}>
            <CopyIcon />
            {copied ? "Copied" : "Copy"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
