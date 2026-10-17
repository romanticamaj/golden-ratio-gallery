# art/originals

Source images for the image works, one file per work, named `<work id>.<ext>`
(e.g. `hokusai-great-wave.jpg`). Only public-domain / CC0 / CC BY files.

- `npm run fetch:art` downloads what it can (Wikimedia Commons, The Met Open Access).
- 故宮 NPM Open Data files (谿山行旅圖、早春圖、翠玉白菜) must be downloaded by hand
  from https://open.npm.gov.tw/ — keep the CC BY 4.0 credit in `src/data/works.ts`.
- `npm run build:images` (also part of `npm run build`) turns these into AVIF/WebP
  variants + blur placeholders in `public/art/` and `src/gen/images.json`.
