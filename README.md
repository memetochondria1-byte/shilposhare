# ShilpoShare

**A bilingual shared-production marketplace concept for Bangladesh.**

Entrepreneurs can browse sample factories and machines, compare synthetic hourly/daily rates, and walk through a booking-request preview. Factory owners can complete a separate static listing form and see a local success preview.

## Status

**Round 1 static frontend mockup, no backend/database/AI code.**

- No backend, database, schema, server API, external API integration, AI model, inference, or AI/ML code is part of this mockup.
- All catalogue content and machine/factory illustrations are sample/demo content, not verified listings.
- Booking and owner-listing forms are UI demonstrations. Their values are used only in temporary JavaScript screen state and are not transmitted or persisted. Refreshing the page resets the flow.
- No real booking request, payment, identity check, factory verification, or NDA is performed.
- Planned features are labelled as planned and are not active in Round 1.

## Live link

https://shilposhare.vercel.app/

Demo app: https://shilposhare.vercel.app/app.html#/factories

## Competition

- Aethermind 2026
- Category: Industry and Enterprise Automation
- SDG 9 — Targets 9.2 and 9.3

## Team members

Replace placeholders with the final team details.

| Name | University | GitHub username |
|---|---|---|
| [FILL IN: team member 1] | [FILL IN] | [FILL IN] |
| [FILL IN: team member 2] | [FILL IN] | [FILL IN] |
| [FILL IN: team member 3] | [FILL IN] | [FILL IN] |
| [FILL IN: add/remove rows as needed] | [FILL IN] | [FILL IN] |

## Tech stack

Only technologies present in the repository:

- HTML5
- CSS3
- Vanilla JavaScript (native ES modules)
- SVG illustrations and icons (inline and standalone)
- Three.js r160, locally vendored for the landing-page 3D visual
- GSAP and ScrollTrigger are vendored but not currently loaded by the page
- Ador Bold local font file: `fonts/ador-bold.ttf`
- Browser-native DOM, URLSearchParams, IntersectionObserver, requestAnimationFrame and form validation APIs
- Browser localStorage is used only for the light/dark theme preference; booking and listing form values are not persisted
- No framework, package manager, build step, backend or database

## Third-party / open-source tools

| Tool / asset | Repository location | License / notes |
|---|---|---|
| Three.js r160 | `vendor/three.module.min.js` | MIT; license copy: `vendor/THREE-LICENSE.txt` |
| GSAP 3.12.5 | `vendor/gsap.min.js` | GreenSock Standard License; vendored, not loaded by current page scripts. Review https://gsap.com/standard-license |
| ScrollTrigger 3.12.5 | `vendor/ScrollTrigger.min.js` | GreenSock Standard License; vendored, not loaded by current page scripts. Review https://gsap.com/standard-license |
| Ador Bold font | `fonts/ador-bold.ttf` | [CONFIRM: font author/source and redistribution license; no font license file is in this repository] |
| Icons | Inline/native SVG | No third-party icon library identified |
| External CDNs / APIs | None used by the current page scripts | No active external CDN or API integration identified |

The root MIT license applies to project code only; it does not replace third-party licenses.

## AI Tools Used

Disclose tools actually used by any team member. Current known development assistance:

| Tool | Use | Scope |
|---|---|---|
| ChatGPT (OpenAI) | Planning, code assistance, code review and documentation/compliance editing | ShilpoShare planning and repository edits |
| [FILL IN: other AI tool, or “None”] | [FILL IN: actual purpose, or “N/A”] | [FILL IN: files/assets, or “N/A”] |
| [FILL IN: any AI tool used by any team member for code, research, data, images, video or audio; or “None”] | [FILL IN] | [FILL IN] |

Do not assume or list tools that were not used. Confirm with every team member before submission.

## AI-Generated Assets

Asset origin cannot be determined reliably from SVG/source files alone. Ask the creator or supplier to confirm each item. Keep `[CONFIRM]` until verified. If an asset is confirmed AI-generated, add a visible “AI-generated” label next to that asset in the UI and an appropriate alt-text note. Do not label an unconfirmed asset as AI-generated.

| Asset | Location | Origin |
|---|---|---|
| CNC cutter | `assets/factories/cnc-cutter.svg` | [CONFIRM] |
| Embroidery machine | `assets/factories/embroidery.svg` | [CONFIRM] |
| Garment press | `assets/factories/garment-press.svg` | [CONFIRM] |
| Industrial sewing machine | `assets/factories/industrial-sewing.svg` | [CONFIRM] |
| Laser cutter | `assets/factories/laser-cutter.svg` | [CONFIRM] |
| Leather cutting | `assets/factories/leather-cutting.svg` | [CONFIRM] |
| Packaging line | `assets/factories/packaging-line.svg` | [CONFIRM] |
| Printing press | `assets/factories/printing-press.svg` | [CONFIRM] |
| Quality table | `assets/factories/quality-table.svg` | [CONFIRM] |
| Screen printing | `assets/factories/screen-print.svg` | [CONFIRM] |
| Sewing line | `assets/factories/sewing-line.svg` | [CONFIRM] |
| Warehouse floor | `assets/factories/warehouse-floor.svg` | [CONFIRM] |
| Brand logo | `assets/shilposhare-logo.svg` | [CONFIRM] |
| Favicon | `favicon.svg` | [CONFIRM] |
| Social preview image | `og-image.svg` | [CONFIRM] |
| Inline hero illustration and other inline SVGs | `index.html` | [CONFIRM] |

Footer note: illustration origins are pending confirmation. The current UI does not claim that any particular asset is AI-generated.

## Static demo and privacy

- The catalogue is hardcoded sample data.
- The booking confirmation uses temporary in-memory screen state only; it is not a real reservation.
- The owner listing form displays a success preview without sending or saving its values.
- The theme preference is the only user preference stored in localStorage.
- Do not enter real personal, payment, password, or confidential business information.

## Run locally

No package manager or build step is required. Serve the repository root over HTTP so native ES modules load:

```bash
git clone https://github.com/memetochondria1-byte/shilposhare.git
cd shilposhare
python -m http.server 8000
```

Open `http://localhost:8000/` or `http://localhost:8000/app.html#/factories`.

## License

MIT. See [LICENSE](LICENSE). Replace `[TEAM NAME]` in the copyright line before final submission.
