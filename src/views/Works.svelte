<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { WORKS, CATEGORY_LABEL, CONFIDENCE } from "../data/catalog";
  import { href, router, type Route } from "../router.svelte";
  import Mosaic from "../components/Mosaic.svelte";

  let { route, embedded = false }: { route: Route; embedded?: boolean } = $props();
  const cats = [...new Set(WORKS.map((w) => w.category))];
  let cat = $state(untrack(() => (embedded ? "" : (route.query.get("cat") ?? ""))));
  let region = $state(untrack(() => (embedded ? "" : (route.query.get("region") ?? ""))));
  let view = $state<"mosaic" | "list">("mosaic");
  let vw = $state(typeof innerWidth !== "undefined" ? innerWidth : 1440);
  const wide = $derived(vw >= 720);
  const list = $derived(WORKS.filter((w) => (!cat || w.category === cat) && (!region || w.region === region)));
  function setCat(c: string) {
    cat = cat === c ? "" : c;
    if (!embedded) router.replaceQuery({ cat: cat || null });
  }
  function setRegion(r: string) {
    region = r;
    if (!embedded) router.replaceQuery({ region: r || null });
  }
  onMount(() => {
    const on = () => (vw = innerWidth);
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  });
</script>

<div class="works" class:page={!embedded}>
  {#if !embedded}
    <header class="head">
      <p class="eyebrow">展廳 · The Gallery</p>
      <h1><span class="brush">展廳</span> <span class="en">Works</span></h1>
      <p class="lede">
        {WORKS.length} 件作品，排成一個黃金矩形：每一間展間都是一個 φ : 1 的矩形，最大的方塊放第一件，依螺線順序往內收。
        <span class="en">{WORKS.length} works laid out as golden rectangles — each room is φ : 1, tiles follow the spiral inward.</span>
      </p>
    </header>
  {/if}
  <div class="filters" role="toolbar" aria-label="篩選 Filters">
    <div class="chips">
      {#each cats as c}
        <button class="chip" aria-pressed={cat === c} onclick={() => setCat(c)}>{CATEGORY_LABEL[c].zh} <span class="en">{CATEGORY_LABEL[c].en}</span></button>
      {/each}
    </div>
    <div class="chips right">
      {#each [["", "全部", "All"], ["taiwan", "台灣", "Taiwan"], ["world", "世界", "World"]] as [v, zh, en]}
        <button class="chip" aria-pressed={region === v} onclick={() => setRegion(v)}>{zh} <span class="en">{en}</span></button>
      {/each}
      <span class="div" aria-hidden="true"></span>
      <button class="chip" aria-pressed={view === "list"} onclick={() => (view = view === "list" ? "mosaic" : "list")}>列表 <span class="en">List</span></button>
    </div>
  </div>
  {#if view === "mosaic"}
    <Mosaic works={list} {wide} />
  {:else}
    <table class="tbl">
      <caption class="visually-hidden">作品列表 Works list</caption>
      <thead><tr><th>作品 Work</th><th>作者 Artist</th><th>年代 Year</th><th>類別 Type</th><th>可信度 Confidence</th></tr></thead>
      <tbody>
        {#each list as w}
          <tr>
            <td><a href={href(`/w/${w.id}`)}>{w.titleZh}</a> <span class="en">{w.titleEn}</span></td>
            <td>{w.artistZh}</td>
            <td class="mono">{w.year}</td>
            <td>{CATEGORY_LABEL[w.category].zh} · {w.region === "taiwan" ? "台灣" : "世界"}</td>
            <td>{CONFIDENCE[w.confidence].zh} <span class="en">{CONFIDENCE[w.confidence].en}</span></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</div>

<style>
  .head {
    max-width: 52rem;
    margin-bottom: var(--s-5);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h1 {
    font-size: clamp(40px, 6vw, 76px);
    font-weight: 400;
    display: flex;
    align-items: baseline;
    gap: 0.3em;
    line-height: 1.1;
  }
  h1 .brush {
    color: var(--gold-bright);
    padding: 0.05em 0.1em;
  }
  h1 .en {
    font-size: 0.42em;
    color: var(--muted);
  }
  .lede {
    font-size: 16px;
    line-height: 1.9;
    color: var(--text-2);
    max-width: 40rem;
  }
  .lede .en {
    display: block;
    font-size: 17px;
    color: var(--muted);
    line-height: 1.6;
    margin-top: 6px;
  }
  .filters {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: var(--s-4);
  }
  .chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .chip .en {
    font-size: 14px;
  }
  .div {
    width: 1px;
    height: 20px;
    background: var(--line-2);
    margin: 0 4px;
  }
  .tbl {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
  }
  .tbl th {
    text-align: left;
    font-weight: 500;
    color: var(--muted);
    font-size: 12px;
    padding: 10px 8px;
    border-bottom: 1px solid var(--line-2);
  }
  .tbl td {
    padding: 12px 8px;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  .tbl a {
    font-family: var(--font-serif);
    font-weight: 600;
  }
  .tbl .en {
    color: var(--muted);
  }
  @media (max-width: 719px) {
    .chip .en {
      display: none;
    }
    .tbl th:nth-child(3),
    .tbl td:nth-child(3),
    .tbl th:nth-child(4),
    .tbl td:nth-child(4) {
      display: none;
    }
    .lede .en {
      font-size: 15.5px;
    }
  }
</style>
