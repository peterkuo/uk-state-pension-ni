# UK State Pension NI Top-Up Calc

Live app: https://peterkuo.github.io/uk-state-pension-ni/ · Public directory: https://peterkuo.github.io/webApps/

A fast, offline-first calculator for **United Kingdom (GB)** residents checking the payback period of buying missing **Class 3 voluntary National Insurance (NI)** years toward the 35-year full **UK new State Pension**.

## Features

- **Instant breakeven calculation**: Step through your qualifying years on record (`0–35`) and missing years to buy (`1–35`) to see exact payback years/months, top-up cost, annual/weekly uplift, and 5/10/15/20-year cumulative net returns.
- **10-year minimum & 35-year cap awareness**: Highlights when a top-up unlocks the 10-year minimum threshold, stops adding value above 35 qualifying years, or leaves you below 10 years.
- **Retirement tax band toggle**: Switch between **0%**, **20% (Basic rate)**, and **40% (Higher rate)** income tax in retirement to see post-tax payback time.
- **GOV.UK 2026/27 & 2025/26 presets + partial-year override**: Defaults to **2026/27** rates (`£241.30/wk` full new State Pension; `£18.40/wk` / `£956.80/yr` Class 3 NI), supports **2025/26** (`£230.25/wk`; `£17.75/wk` / `£923.00/yr`), and accepts an optional custom HMRC partial-year quote.
- **100% local & offline**: Zero uploads, zero runtime external dependencies, shareable URL hash state, and a portable single-file offline HTML export (`Ctrl+S` / `⌘S`).

## Disclaimer

For local estimation only — not regulated financial, tax or pension advice. Does not model pre-2016 contracting-out deductions (COPE), Triple Lock uprating, Pension Credit interactions, or historic-year rate rules. Always check your official State Pension forecast on GOV.UK and consult the Future Pension Centre before making voluntary NI payments to HMRC.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/uk-state-pension-ni/`. The request uses a fixed title and a random cache buster, excluding URL parameters, fragments, and user inputs. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for a new release on each visit. Installed home-screen copies keep a separate release and update only when you press **? → Check for updates and install**. Use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a fixed offline snapshot.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the repository root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
