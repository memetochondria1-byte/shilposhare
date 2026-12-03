# ShilpoShare

**শিল্পশেয়ার — কারখানা ছাড়াই নিজের ব্র্যান্ড তৈরি করুন।**  
ShilpoShare is a Bangladesh-focused shared-production marketplace concept. Factory owners can list idle machines and workspace; entrepreneurs can discover production capacity and estimate short-term rentals without buying equipment or owning a factory.

**Round 1 frontend demo:** https://memetochondria1-byte.github.io/shilposhare/app.html  
**Marketing site:** https://memetochondria1-byte.github.io/shilposhare/  
**Repository:** https://github.com/memetochondria1-byte/shilposhare

## Problem and solution

Small brands and early-stage entrepreneurs may need industrial equipment but cannot justify purchasing machines or leasing an entire factory. At the same time, factories can have unused production capacity. ShilpoShare demonstrates a marketplace that makes this capacity discoverable and bookable in hourly or daily rental units.

## Target users

- **Entrepreneurs / buyers:** discover factories, compare machine types and sample rates, and create a demo rental request.
- **Factory owners:** create a sample factory and machine listing, preview it, and respond to demo booking requests.
- **Reviewers / admins:** inspect pending sample listings and simulate verification decisions.

## Frontend features

- Bilingual Bangla / English interface.
- Factory discovery with name, location, machine category, price and availability filters.
- Factory details, machine specifications and sample hourly / daily rates.
- Rental date and duration selection with an estimated price breakdown.
- Demo booking reference and confirmation screen.
- Owner dashboard, add-factory / machine form, listing preview and incoming request actions.
- Booking history and pending / accepted / rejected / completed status presentation.
- Admin review queue with simulated approve / reject actions.
- Responsive layouts and the existing ShilpoShare visual identity.

## Competition compliance and demo disclaimer

This repository is a **static frontend-only prototype** for Aethermind 2026 Round 1.

- No backend, database, server-side logic, external business API, or AI/ML feature is used by the demo app.
- Demo records and the selected demo role exist in JavaScript memory only. Reloading the page resets them.
- Demo bookings, owner responses and admin verification are simulations. They are not transmitted, persisted, legally binding, or connected to real factories.
- The role picker is not authentication. It does not verify identity or protect private data.
- Sample factories, machines, people, booking references, prices and statuses are synthetic and must not be presented as real marketplace activity.
- Do not enter real personal information, credentials, or confidential business data.

## Run locally

No package manager or build step is required. Serve the repository root over HTTP so JavaScript modules load correctly:

```bash
git clone https://github.com/memetochondria1-byte/shilposhare.git
cd shilposhare
python -m http.server 8000
```

Open:

- Marketing site: http://localhost:8000/
- Frontend demo app: http://localhost:8000/app.html

## Demo walkthrough

1. Open `app.html` and choose **Entrepreneur** to browse factories and create a demo booking.
2. Choose **Factory owner** to add a factory and machine, preview the listing, and accept or reject the seeded demo request.
3. Choose **Admin reviewer** to approve or reject the seeded pending factory.
4. Use **Reset demo data** in the footer to restore the sample state without writing anything to a database.

There are no passwords or production demo credentials. Selecting a role only changes the in-memory demo persona.

## Technologies

HTML5, CSS, vanilla JavaScript ES modules, SVG sample illustrations, and locally vendored Three.js / GSAP assets used by the marketing site's visual layer. No frontend build tool is required.

## AI tools disclosure

ChatGPT (OpenAI) was used to assist with planning, code changes and review. The team should add any other AI tools used by its members to the final competition disclosure.

## License

No `LICENSE` file is currently included, so the repository does not yet declare an open-source license. Add a license only after the project owner chooses the intended reuse terms.
