# Responsive guidelines

## 1. Principles

1. **Exact at the artboards.** At each design viewport (e.g. 390 and 1440) the build matches the reference within tolerance.
2. **Interpolate in between.** Typography and spacing that differ between artboards are fluid (`npm run fluid`). Layout switches at designed breakpoints.
3. **Clamp outside.** Below the smallest artboard, down to 320px, values stay at the mobile value and nothing breaks. Above the largest, content stays at `--container-max`, centred.
4. **Never invent.** If the design doesn't show how a section behaves between artboards, ask (it's an open question in HANDOFF §10). Until there is an answer, use the most literal reading: same structure, fluid values.

## 2. Breakpoints

- Defined per project in `tokens.css` as `--bp-*`. Only designed or stated breakpoints.
- Queries use the literal value with a comment naming the token, and modern range syntax:

```css
@media (width >= 1024px) { /* --bp-lg */ }
```

- Mobile-first: the base styles are the smallest artboard. Queries add the larger arrangements.
- `npm run check` rejects query widths that aren't `--bp-*` values.

## 3. Fluid or stepped?

| Changes between artboards | Technique |
|---|---|
| Font size, line height, letter-spacing | Fluid token |
| Section padding, gaps, page margin | Fluid token |
| Columns, order, direction, visibility | Breakpoint (media query), or container query for components |
| Image crop or source (art direction) | `<Picture>` with media sources at a breakpoint |
| Component shape at different container widths | Container query on a `.cq` parent |

## 4. Layout rules

- Section roots are full width. Content sits in `.container`, which sets the max width and page margins.
- Use grid and flexbox with tokens for columns and gaps. Avoid fixed widths. Use `max-width` and `minmax()`.
- No fixed heights on anything that contains text. Use `min-height` only when the design states it (e.g. a hero at the frame height). Prefer `svh` over `vh` for full-screen sections on mobile.
- Never `width: 100vw`: it includes the scrollbar and causes horizontal scrolling on Windows. Use `100%`.
- Never hide overflow to cover a layout bug (`overflow-x: hidden` on `body`). Fix the element that overflows. The smoke test lists offenders.
- Long words and URLs: `overflow-wrap: anywhere` where content is user- or CMS-provided.

## 5. Images

- `<Image>` uses `layout="constrained"` by default (set in `astro.config.ts`): `srcset` and `sizes` are generated. Use `layout="full-width"` for edge-to-edge images and `layout="fixed"` for logos and icons.
- Set `sizes` explicitly when the image occupies part of the viewport in a multi-column layout, e.g. `sizes="(width >= 1024px) 50vw, 100vw"`.
- Keep aspect ratios as designed: `aspect-ratio` with `object-fit: cover` and the focal point from HANDOFF §8 (`object-position`).

## 6. Touch and interaction

- Interactive targets are at least 24×24 CSS px (WCAG 2.2 AA). If the design is smaller, report it to the designer.
- Don't rely on hover for information or navigation. Hover styles go inside `@media (hover: hover)` when the design shows hover-only effects.
- Mobile menus use `src/scripts/disclosure.ts`. The panel is visible without JS.

## 7. Testing

| Check | How |
|---|---|
| Match at the artboards | `npm run qa` (fidelity, per section) |
| No breakage at 320–1920px | `npm run qa:smoke` (overflow sweep at nine widths) |
| Visual check between artboards | `npm run qa:inspect -- --url <route> --viewport-width 1024 --screenshot qa/results/<name>.png` |
| Real devices | Open the Netlify deploy preview on a phone (iOS Safari and Android) |
