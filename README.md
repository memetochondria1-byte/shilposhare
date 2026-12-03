# ShilpoShare

**ShilpoShare: a shared production space platform for Bangladesh.**

A bilingual concept marketplace where entrepreneurs can discover sample factory capacity and explore short-term machine or workspace rentals, while factory owners can preview listings and demo booking requests.

## Status

Round 1 static frontend mockup. No backend, database, or AI code yet.

All factory, machine, account, and booking data in the demo is synthetic and held in browser memory. It resets when the page is reloaded. The role selector is a demo persona switch, not real authentication. No real booking or factory verification takes place.

## Live demo

https://shilposhare.vercel.app/

## Competition

- **Competition:** Aethermind 2026
- **Category:** Category 2.5 — Industry and Enterprise Automation
- **UN Sustainable Development Goal:** SDG 9 — Industry, Innovation and Infrastructure
- **Relevant targets:** 9.2 and 9.3

## Team members

Replace the placeholders with the final team details before submission.

| Name | University | GitHub username |
|---|---|---|
| [FILL IN: team member 1] | [FILL IN] | [FILL IN] |
| [FILL IN: team member 2] | [FILL IN] | [FILL IN] |
| [FILL IN: team member 3] | [FILL IN] | [FILL IN] |
| [FILL IN: add/remove rows as needed] | [FILL IN] | [FILL IN] |

## Tech stack

Only technologies and assets present in this repository are listed:

- HTML5
- CSS3
- Vanilla JavaScript using native ES modules
- SVG (inline and standalone illustrations)
- Three.js r160, locally vendored for the 3D visual layer
- Ador Bold local font file (`fonts/ador-bold.ttf`)
- Browser-native APIs such as DOM, IntersectionObserver, requestAnimationFrame, and Web Storage for the theme preference
- No package manager, framework, build step, backend, or database is required

## AI Tools Used

The current project documentation already records ChatGPT assistance. Confirm the scope and add any other tools used by any team member.

| Tool | What it was used for | Where used |
|---|---|---|
| ChatGPT (OpenAI) | Planning, code assistance, code review, and repository documentation/compliance edits | Project planning and changes across the repository; this README and the compliance edits |
| [FILL IN: other AI tool, or write “None”] | [FILL IN: purpose, or “N/A”] | [FILL IN: files, assets, data, or “N/A”] |
| [FILL IN: any AI tools used for data, images, video, or audio; or write “None”] | [FILL IN: identify generated/assisted material] | [FILL IN: exact asset paths or data files] |

Do not list a tool unless a team member actually used it. If AI tools were used by any team member to write code, create data, or make audio, disclose them here.

## Third-party / Open-source Tools and APIs

| Tool / asset | Version / location | License / status |
|---|---|---|
| Three.js | r160; `vendor/three.module.min.js` | MIT; see `vendor/THREE-LICENSE.txt` |
| GSAP | 3.12.5; `vendor/gsap.min.js` | GreenSock Standard License; review the applicable terms at https://gsap.com/standard-license. The vendored file is not referenced by the current page scripts. |
| ScrollTrigger | 3.12.5; `vendor/ScrollTrigger.min.js` | GreenSock Standard License; review the applicable terms at https://gsap.com/standard-license. The vendored file is not referenced by the current page scripts. |
| Ador Bold font | `fonts/ador-bold.ttf` | [CONFIRM: font author/source and redistribution license; no font license file was found in the repository] |
| Icons | Inline/native SVG in project HTML and assets | No third-party icon library identified |
| Google Fonts / external CDN scripts | Not found in the active HTML/CSS imports | No Google Fonts import or active external CDN script found |
| External APIs | None identified in the current frontend code | No external API integration identified |

The active 3D implementation imports the local Three.js r160 module. The `js/data/api.js` file is a frontend adapter interface backed by the in-memory local adapter; it does not make network API requests.

Third-party components retain their own license terms. The root MIT license applies to ShilpoShare project code and does not replace the licenses of separately identified third-party assets.

## AI-Generated Assets

Asset origin cannot be reliably established from the files themselves. Confirm the origin of each item below with the person who created or supplied it. Replace `[CONFIRM]` with either **AI-generated** or **created by the team / not AI-generated**. Add a visible AI-generated label and an “AI-generated” alt-text note only to assets confirmed as fully AI-generated.

| Asset | Location | Origin |
|---|---|---|
| CNC cutter illustration | `assets/factories/cnc-cutter.svg` | [CONFIRM] |
| Embroidery machine illustration | `assets/factories/embroidery.svg` | [CONFIRM] |
| Garment press illustration | `assets/factories/garment-press.svg` | [CONFIRM] |
| Industrial sewing illustration | `assets/factories/industrial-sewing.svg` | [CONFIRM] |
| Laser cutter illustration | `assets/factories/laser-cutter.svg` | [CONFIRM] |
| Leather cutting illustration | `assets/factories/leather-cutting.svg` | [CONFIRM] |
| Packaging line illustration | `assets/factories/packaging-line.svg` | [CONFIRM] |
| Printing press illustration | `assets/factories/printing-press.svg` | [CONFIRM] |
| Quality table illustration | `assets/factories/quality-table.svg` | [CONFIRM] |
| Screen printing illustration | `assets/factories/screen-print.svg` | [CONFIRM] |
| Sewing line illustration | `assets/factories/sewing-line.svg` | [CONFIRM] |
| Warehouse floor illustration | `assets/factories/warehouse-floor.svg` | [CONFIRM] |
| Brand logo | `assets/shilposhare-logo.svg` | [CONFIRM] |
| Favicon | `favicon.svg` | [CONFIRM] |
| Social preview artwork | `og-image.svg` | [CONFIRM] |
| Inline hero machine illustration | `index.html` (inline SVG) | [CONFIRM] |
| Other inline SVG illustrations/icons | `index.html` | [CONFIRM] |

The site footer includes the requested note: “Some illustrations on this site are AI-generated.” This general note does not establish the origin of any individual asset; complete the asset-by-asset confirmation above.

## Static demo and privacy notes

- This is a static frontend-only Round 1 mockup.
- No backend, database, server-side processing, external API integration, or AI/ML implementation was identified in the current source tree.
- Demo records and selected demo role exist in JavaScript memory only and reset on reload.
- The theme preference is stored locally in the browser; no product, booking, or account data is persisted by the demo.
- Do not enter real personal information, passwords, credentials, or confidential business information.
- Seeded people, contact details, factories, machines, prices, and booking records are fictional demo data.

## Run locally

No package manager or build step is required. Serve the repository root over HTTP so JavaScript modules load correctly:

```bash
git clone https://github.com/memetochondria1-byte/shilposhare.git
cd shilposhare
python -m http.server 8000
```

Open the marketing site at http://localhost:8000/ or the demo app at http://localhost:8000/app.html.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
