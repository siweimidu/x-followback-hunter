# Dashboard design — Claude light

The HTML dashboard follows the **Claude Design System (light)** tokens shipped with the
UI design skill (`高颜值设计skill / _extracted / Claude`):

| Role | Token | Value |
|---|---|---|
| Page background | `--bg-100` / `--background` | `#faf9f5` (warm paper) |
| Foreground ink | `--text-800` / `--foreground` | `#3d3929` |
| Muted foreground | `--text-500` | `#6e6d68` |
| Primary accent | `--brand-500` | `#c96442` (terracotta) |
| Primary text link | `--brand-700` | `#934828` |
| Brand tint | `--brand-100` / `--brand-200` | `#f4e0d5` / `#ebc6b6` |
| Secondary surface | `--bg-200` / `--card` | `#f5f4ef` |
| Muted surface | `--bg-300` | `#ede9de` |
| Border | `--border-300` / `--border-400` | `#dad9d4` / `#cdcabf` |
| Success | `--success-500` / `--success-100` / `--success-700` | `#788c5d` / `#e7ecdd` / `#4f5d3a` |
| Lavender (chart-2) | `--chart-2` | `#9c87f5` (交友/扩列 tag: `#ece8fb` / `#5a47a8`) |
| Radius | `--radius-sm` → `--radius-2xl` | 8 / 12 / 16 / 20 / 24 px |
| Shadows | xs / sm / lg / xl | quiet 1–3 px, ≤ 10% opacity |

Typography:

- Display: **Newsreader** (Chinese fallback: Noto Serif SC → Songti SC → SimSun → Georgia)
- Reading / bio: **Lora** (Chinese fallback: Songti SC → Noto Serif SC)
- UI / numbers: **Poppins** (Chinese fallback: PingFang SC → Microsoft YaHei)
- Labels / meta: **Geist Mono**
- Loaded via Google Fonts `<style>@import</style>`; every family has a local serif/sans fallback so the page still works offline.

Principles kept from the Claude design system:

1. Warm neutral paper carries most of the interface; terracotta is used sparingly (hero total card, primary CTA, active pagination, link ink).
2. One editorial focal point per screen: `回关型蓝V账号名单.` in large Newsreader with a terracotta full stop.
3. Quiet, low-opacity shadows (xs – lg) and generous radii (20–24 px for panels, 16–20 px for cards).
4. Small uppercase mono eyebrows (`FOLLOW-BACK BLUE-CHECK INDEX`, `DISTRIBUTION`, `THE LIST`) structure the page.
5. Calm badges: brand-tinted for mutual keywords, lavender for friend-seeking, olive for “follows me”, neutral for ratio-closeness.
6. Data cells are right aligned with tabular numerals; the bio column is set in Lora so the table reads like an index of profiles rather than a spreadsheet.

Colour semantics used by the table:

| Element | Meaning | Colour |
|---|---|---|
| `✓ 蓝V` pill | X verified account | brand-100 bg / brand-800 text / brand-200 border |
| 互关词 tag | bio says 互关/回关/必回/互fo/Followback | brand-100 / brand-800 |
| 交友扩列 tag | bio says 交友/扩列/找朋友 | lavender tint `#ece8fb` / `#5a47a8` |
| 已关注你 tag | already follows you | success-100 / success-700 |
| 粉丝≈关注 tag | ratio within band | bg-300 / text-600 |
| score ≥ 70 | high | success-100 / success-700 |
| score 55–69 | mid | brand-100 / brand-800 |
| score < 55 | normal | bg-300 / text-500 |
| ratio bar green | 0.8 – 1.25 | success-500 |
| ratio bar terracotta | 0.65 – 1.55 (edge) | brand-500 |
| ratio bar grey | outside band, allowed via keywords | text-300 |

Interactions: 18 columns; sticky toolbar; sticky table header; search (`/`), 6 filter chips,
7 sorts, page sizes 50/100/200/500/2000, batch open, copy handles, row click → `x.com/<handle>`.
All rows and hyperlinks are static in the HTML (no server, no JS required to see links).

## Brand lockup, profile card, follow card and toolbar

- **Brand mark** — 36 px black rounded square containing the real **X logo** as inline SVG
  (white glyph on `#0f1419`), followed by “Follow-back Hunter” in Newsreader and the mono
  “Editorial Dashboard” tag. The favicon is the same X mark as an inline data-URI SVG.
  The account's own avatar is used in the profile card and the floating follow card.
- **Candidate rows** — the list shows the nickname as plain text only; **no candidate
  account avatars are rendered or fetched** (fewer network requests, cleaner list).
- **Left account card** — the hero puts the account card on the **left** (372 px column):
  a terracotta `点击关注作者 ↗` strip on top, then 52 px avatar, display name in Newsreader,
  `@handle ↗`, and the 2-column meta grid (Source / Snapshot / Screened / Sort). The headline
  and lead sit to its right. Below 1250 px the layout collapses to title first, card second.
- **Floating follow card** — a fixed bottom-right glass card on every screen and every table
  page: avatar + `关注作者` + `@handle` + a dark pill button with the X glyph and `关注`;
  links to `https://x.com/<handle>`. On ≤600 px the kicker hides and the card shrinks.
- **Responsive table** — all 18 columns at ≥1528 px; at 1527 / 1303 / 1127 / 900 px breakpoints
  secondary columns hide in stages and decrease `min-width` (1248 → 1072 → 864 → 690 px) so
  the document width equals the viewport at 1366, 1024 and 768 px (no horizontal overflow).
- **Toolbar** — floating white rounded card (18 px radius, `--shadow-sm`) inside a sticky
  blurred band: search field on `--bg-100`, segmented filter group on `--bg-200` (active
  chip gets a white raised pill with brand ink), two compact selects, and three buttons
  (outline / terracotta primary / quiet ghost). Controls are short-labelled so everything
  fits one line on a 1500 px desktop.

