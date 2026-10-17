<script lang="ts">
  import { CONFIDENCE, type Confidence } from "../data/catalog";
  let { value, detailed = false }: { value: Confidence; detailed?: boolean } = $props();
  const c = $derived(CONFIDENCE[value]);
</script>

<span class="badge c-{value}" title="可信度 Confidence: {c.zh} {c.en} — {c.noteZh} / {c.noteEn}">
  <span class="pips" aria-hidden="true">
    {#each [1, 2, 3, 4] as i}<i class:on={c.level >= i}></i>{/each}
  </span>
  <span class="t">可信度 <b>{c.zh}</b> <span class="en">{c.en}</span></span>
  {#if detailed}<span class="note">{c.noteZh} · <span class="en">{c.noteEn}</span></span>{/if}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 10px;
    font-size: 12.5px;
    color: var(--text-2);
    padding: 5px 12px 5px 10px;
    border: 1px solid var(--line-2);
    border-radius: 999px;
    line-height: 1.4;
  }
  .badge b {
    font-weight: 600;
    color: var(--text);
  }
  .en {
    font-size: 13.5px;
  }
  .pips {
    display: inline-flex;
    gap: 3px;
  }
  .pips i {
    width: 5px;
    height: 12px;
    border-radius: 1px;
    background: var(--surface-3);
  }
  .pips i.on {
    background: var(--gold);
  }
  .c-debunked,
  .c-control {
    border-color: color-mix(in srgb, var(--accent-lift) 55%, transparent);
  }
  .c-debunked b,
  .c-control b {
    color: #f3b394;
  }
  .c-strong {
    border-color: color-mix(in srgb, var(--gold) 55%, transparent);
  }
  .note {
    color: var(--muted);
    font-size: 12px;
    flex-basis: 100%;
    padding-left: 32px;
  }
  .note .en {
    font-size: 13px;
  }
</style>
