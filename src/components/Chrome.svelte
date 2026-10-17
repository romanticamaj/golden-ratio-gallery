<script lang="ts">
  import { href, router } from "../router.svelte";
  import { prefs } from "../lib/state/prefs.svelte";

  const links = [
    { to: "/works", zh: "展廳", en: "Works", match: ["works", "work"] },
    { to: "/about", zh: "關於 φ", en: "About", match: ["about"] },
    { to: "/lab", zh: "實驗室", en: "Lab", match: ["lab"] },
  ];
</script>

<header class="chrome" class:solid={router.current.name !== "home"}>
  <div class="left">
    <a class="gary" href="https://www.garyhsieh.com/" data-external rel="author">
      <span class="zh">謝冠宇</span><span class="en-name">Gary Hsieh</span>
    </a>
    <span class="sep" aria-hidden="true"></span>
    <a class="home brush" href={href("/")} aria-label="黃金比例 首頁 Golden Ratio Gallery home">黃金比例</a>
  </div>
  <nav aria-label="主選單 Main">
    {#each links as l}
      <a href={href(l.to)} aria-current={l.match.includes(router.current.name) ? "page" : undefined}>
        <span>{l.zh}</span><span class="en">{l.en}</span>
      </a>
    {/each}
    <button
      class="icon"
      onclick={() => prefs.toggleSound()}
      aria-pressed={prefs.sound}
      title={prefs.sound ? "合成音效：開 Sound on" : "合成音效：關 Sound off"}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
        {#if prefs.sound}<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />{:else}<path d="M16 9.5l5 5M21 9.5l-5 5" />{/if}
      </svg>
      <span class="visually-hidden">{prefs.sound ? "關閉聲音 Sound off" : "開啟聲音 Sound on"}</span>
    </button>
    <button
      class="icon"
      onclick={() => prefs.toggleMotion()}
      aria-pressed={prefs.reduced}
      title={prefs.reduced ? "減少動態：開 Reduced motion" : "減少動態：關 Full motion"}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">
        <circle cx="12" cy="12" r="7.5" />
        {#if prefs.reduced}<path d="M12 4.5v15" />{:else}<path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" />{/if}
      </svg>
      <span class="visually-hidden">切換動態 Toggle motion</span>
    </button>
  </nav>
</header>

<style>
  .chrome {
    position: fixed;
    inset: 0 0 auto 0;
    z-index: 50;
    height: var(--nav-h);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--gutter);
    background: linear-gradient(to bottom, rgba(16, 14, 12, 0.92), rgba(16, 14, 12, 0));
    transition: background var(--dur-4);
  }
  .chrome.solid {
    background: linear-gradient(to bottom, rgba(16, 14, 12, 0.97) 60%, rgba(16, 14, 12, 0));
  }
  .left {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }
  .gary {
    text-decoration: none;
    font-family: var(--font-serif);
    font-size: 14px;
    letter-spacing: 0.12em;
    color: var(--text-2);
    display: flex;
    gap: 0.6em;
    align-items: baseline;
    white-space: nowrap;
  }
  .gary:hover {
    color: var(--text);
  }
  .en-name {
    font-family: var(--font-latin);
    font-style: italic;
    letter-spacing: 0.04em;
    font-size: 15px;
    color: var(--muted);
  }
  .sep {
    width: 1px;
    height: 16px;
    background: var(--line-2);
  }
  .home {
    text-decoration: none;
    font-size: 22px;
    letter-spacing: 0.08em;
    color: var(--gold-bright);
    white-space: nowrap;
    line-height: 1;
    padding: 0.1em 0.05em;
  }
  nav {
    display: flex;
    align-items: center;
    gap: clamp(10px, 2vw, 28px);
  }
  nav a {
    text-decoration: none;
    font-size: 14px;
    color: var(--text-2);
    display: flex;
    gap: 0.45em;
    align-items: baseline;
    padding: 10px 0;
    position: relative;
    white-space: nowrap;
  }
  nav a .en {
    font-size: 14px;
    color: var(--muted);
  }
  nav a:hover,
  nav a[aria-current="page"] {
    color: var(--text);
  }
  nav a[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 4px;
    height: 1px;
    background: var(--gold);
  }
  .icon {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    color: var(--muted);
    border-radius: 50%;
    transition: color var(--dur-2), background var(--dur-2);
  }
  .icon:hover {
    color: var(--text);
    background: var(--surface-2);
  }
  .icon[aria-pressed="true"] {
    color: var(--gold-bright);
  }
  @media (max-width: 899px) {
    nav a .en,
    .en-name {
      display: none;
    }
  }
  @media (max-width: 559px) {
    .gary,
    .sep {
      display: none;
    }
    nav {
      gap: 12px;
    }
    nav a {
      font-size: 13px;
    }
    .icon {
      width: 32px;
      margin: 0 -4px;
    }
  }
</style>
