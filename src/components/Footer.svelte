<script lang="ts">
  import { href } from "../router.svelte";
</script>

<footer class="foot">
  <div class="in">
    <div class="sig">
      <a class="brush home" href={href("/")}>黃金比例</a>
      <p>一個關於比例、觀看與懷疑的展廳。<span class="en">A gallery about proportion, looking, and doubt.</span></p>
    </div>
    <nav aria-label="頁尾 Footer">
      <a href={href("/works")}>展廳 Works</a>
      <a href={href("/about")}>關於 φ About</a>
      <a href={href("/about") + "#credits"}>影像來源 Credits</a>
      <a href={href("/lab")}>實驗室 Lab</a>
    </nav>
    <div class="by">
      <a href="https://www.garyhsieh.com/" data-external>← 謝冠宇 Gary Hsieh · garyhsieh.com</a>
      <p>程式碼 MIT · 影像依各自授權（公有領域 / CC0 / CC BY）。<span class="en">Code MIT; images under their own open licences.</span></p>
    </div>
  </div>
</footer>

<style>
  .foot {
    border-top: 1px solid var(--line);
    margin-top: var(--s-6);
    padding: var(--s-5) var(--gutter) calc(var(--s-6) + 20px);
  }
  .in {
    max-width: 1440px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1.618fr 1fr 1.618fr;
    gap: var(--s-5);
    font-size: 14px;
    color: var(--muted);
  }
  .home {
    font-size: 34px;
    color: var(--gold-bright);
    text-decoration: none;
    padding: 0.05em 0.1em;
  }
  .sig p,
  .by p {
    margin-top: 8px;
    line-height: 1.8;
  }
  .en {
    display: block;
    font-family: var(--font-latin);
    font-style: italic;
    font-size: 15px;
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  a {
    color: var(--text-2);
    text-decoration: none;
  }
  a:hover {
    color: var(--text);
    text-decoration: underline;
  }
  @media (max-width: 719px) {
    .in {
      grid-template-columns: 1fr;
    }
  }
</style>
