# ShilpoShare

**A bilingual shared-production marketplace concept for Bangladesh.**

ShilpoShare is a proposed marketplace where small entrepreneurs can discover sample factory machines and workspace for short-term production, while factory owners can present idle capacity for hourly or daily rental. The initial concept focuses on Mirpur, Gazipur and Narayanganj.

## Competition status

**Aethermind 2026 — Round 1 static frontend mockup, no backend/database/AI code.**

- This repository demonstrates a clickable frontend journey using hardcoded sample data.
- There is no backend, database, schema, server API, external API integration, AI model, inference, or AI/ML code in this Round 1 mockup.
- Search, filters, machine details, booking review/confirmation and owner listing are frontend demonstrations only.
- Form values are not sent to a server and are not persisted. Booking confirmation exists only in temporary in-memory screen state and resets on refresh.
- Factory names, photos, machine availability, rates and booking details are sample content, not verified real-world listings or market research.
- No real booking, payment, factory verification, identity check or NDA is performed.
- Any future backend, payment, verification, NDA or operator-support work is planned scope only.

## Live demo

- Landing page: https://shilposhare.vercel.app/
- Demo app: https://shilposhare.vercel.app/app.html#/factories
- Repository: https://github.com/memetochondria1-byte/shilposhare

## Competition alignment

- **Event:** Aethermind 2026
- **Category:** Industry and Enterprise Automation
- **SDG alignment:** Goal 9, Targets 9.2 and 9.3
- **Initial concept locations:** Mirpur, Gazipur and Narayanganj, Bangladesh

## Team

| Role | University | GitHub |
|---|---|---|
| Project maintainer | Independent University, Bangladesh (IUB) | [memetochondria1-byte](https://github.com/memetochondria1-byte) |

The full team roster was not available in the project information when this README was prepared. Add the remaining members' names, universities and GitHub usernames after confirming the final team list. Do not infer membership from repository contributors alone.

**Project/team label used for the repository license:** ShilpoShare Team.

## Market sizing and validation approach

No TAM/SAM/SOM figures, interview counts or survey results are claimed because no verifiable primary research dataset or source has been supplied.

Use these definitions when the team completes its research:

- **TAM:** Bangladesh-wide annual addressable rental value for relevant manufacturing machine-hours. Calculate from eligible machine capacity, bookable hours, utilization assumptions and validated rental rates.
- **SAM:** The portion of TAM serviceable in the initial Mirpur, Gazipur and Narayanganj clusters, limited to relevant machine categories and reachable factory partners.
- **SOM:** The share the team can realistically serve during the chosen pilot period, constrained by signed/consenting supply, operational capacity and validated demand.
- **Primary research:** Interview factory owners and small entrepreneurs; record date, participant segment, consent, question set and anonymized findings. Run a documented survey only when the response count and collection method can be reported accurately.

Until that work is complete, the landing page labels market sizing and research as unvalidated rather than inventing statistics.

## Illustrative planning assumptions

The website uses a **proposed 10–15% booking commission** as a business-model hypothesis, not an established market rate.

For discussion only, the current unit-economics scenario uses:
- Average booking value: **BDT 5,000** (illustrative assumption, not observed transaction data).
- Bookings per factory per month: **20** (illustrative utilization assumption, not a forecast).
- Gross platform commission per booking at 10–15%: **BDT 500–750**, before payment fees, support, refunds, taxes and customer acquisition costs.
- Illustrative monthly gross commission per factory at those assumptions: **BDT 10,000–15,000**, before costs and only if all assumed bookings complete successfully.

The roadmap and SDG cards show proposed pilot targets, not achieved impact. Validate them with factory partners and real pilot activity before presenting them as results.

## Tech stack actually present

- HTML5
- CSS3
- Vanilla JavaScript using native ES modules
- Inline and standalone SVG illustrations/icons
- Three.js r160, locally vendored for the landing-page and demo 3D visuals
- GSAP 3.12.5 and ScrollTrigger 3.12.5 are present in `vendor/`, but are not loaded by the current page scripts
- Typography: restored local `Ador Bold` (`fonts/ador-bold.ttf`) for headings and selected bold display text; Inter for Latin body copy and Noto Sans Bengali for Bengali body copy, with `font-display: swap`, `font-synthesis: none` and system fallbacks.
- Font license note: Ador Bold source and redistribution permission documented noy, font provider er sathe confirm korte hobe.
- Browser-native DOM, URL/hash routing, URLSearchParams, IntersectionObserver, requestAnimationFrame and native form validation
- Browser `localStorage` is used only for the light/dark theme preference; booking and listing form values are not persisted
- No frontend framework, package manager or build step

## Third-party / open-source tools and licenses

| Tool / asset | Location | License / status |
|---|---|---|
| Three.js r160 | `vendor/three.module.min.js` | MIT; repository includes `vendor/THREE-LICENSE.txt` |
| GSAP 3.12.5 | `vendor/gsap.min.js` | GreenSock Standard License; vendored but not loaded by current page scripts. Review the applicable terms at https://gsap.com/standard-license |
| ScrollTrigger 3.12.5 | `vendor/ScrollTrigger.min.js` | GreenSock Standard License; vendored but not loaded by current page scripts. Review the applicable terms at https://gsap.com/standard-license |
| Icons and illustrations | Inline SVG and `assets/` | No third-party icon package identified. Individual asset creators/origins are not documented yet. |
| External CDN / API | None identified in current page scripts | No active external API integration is part of this mockup. |

The repository's MIT license applies to ShilpoShare project code only. It does not override the license terms of vendored libraries or fonts.

## AI Tools Used

Known AI-assisted development disclosure for this repository:

| Tool | Use | Scope |
|---|---|---|
| ChatGPT (OpenAI) | Planning, implementation assistance, code review and documentation/compliance editing | ShilpoShare project planning and frontend repository work |
| Other AI tools | No other tools are identified in the project information currently available | The team should confirm whether any member used AI tools for code, research, data, images, video or audio before submission |

This section must reflect the actual use of every team member. Do not report a tool as unused until the full team has confirmed.

## AI-Generated Assets

No asset is labelled as AI-generated because the source/origin of the existing SVGs and illustrations has not been confirmed by their creators. Unknown origin does **not** mean an asset is AI-generated.

| Asset | Location | Current origin record |
|---|---|---|
| CNC cutter | `assets/factories/cnc-cutter.svg` | Not documented; creator confirmation needed |
| Embroidery machine | `assets/factories/embroidery.svg` | Not documented; creator confirmation needed |
| Garment press | `assets/factories/garment-press.svg` | Not documented; creator confirmation needed |
| Industrial sewing machine | `assets/factories/industrial-sewing.svg` | Not documented; creator confirmation needed |
| Laser cutter | `assets/factories/laser-cutter.svg` | Not documented; creator confirmation needed |
| Leather cutting | `assets/factories/leather-cutting.svg` | Not documented; creator confirmation needed |
| Packaging line | `assets/factories/packaging-line.svg` | Not documented; creator confirmation needed |
| Printing press | `assets/factories/printing-press.svg` | Not documented; creator confirmation needed |
| Quality table | `assets/factories/quality-table.svg` | Not documented; creator confirmation needed |
| Screen printing | `assets/factories/screen-print.svg` | Not documented; creator confirmation needed |
| Sewing line | `assets/factories/sewing-line.svg` | Not documented; creator confirmation needed |
| Warehouse floor | `assets/factories/warehouse-floor.svg` | Not documented; creator confirmation needed |
| Brand logo | `assets/shilposhare-logo.svg` | Not documented; creator confirmation needed |
| Favicon | `favicon.svg` | Not documented; creator confirmation needed |
| Social preview | `og-image.svg` | Not documented; creator confirmation needed |
| Inline hero and other SVG artwork | `index.html` | Not documented; creator confirmation needed |

**Visible disclosure:** illustration origins are not yet documented. If the team confirms that a specific asset was AI-generated, add an “AI-generated” label beside that asset and disclose it here. Do not apply that label to unconfirmed assets.

## Demo privacy and limitations

- Catalogue data and prices are synthetic examples.
- Booking review and confirmation are local visual states only, not reservations.
- Owner listing submit shows a success preview only; values are neither transmitted nor stored.
- Refreshing the page resets temporary booking/listing state.
- The theme preference is the only user preference stored in browser localStorage.
- Do not enter real personal, payment, password or confidential business information.

## Run locally

No build step or package manager is required. Serve the repository root over HTTP so native ES modules load:

```bash
git clone https://github.com/memetochondria1-byte/shilposhare.git
cd shilposhare
python -m http.server 8000
```

Open `http://localhost:8000/` or `http://localhost:8000/app.html#/factories`.

## License

MIT. See [LICENSE](LICENSE). The copyright holder is listed as **ShilpoShare Team**; confirm that this is the team's preferred legal attribution before final submission.
