# ShilpoShare

**শিল্পশেয়ার — কারখানা ছাড়াই নিজের ব্র্যান্ড তৈরি করুন।**  
Rent factory machines and workspace by the hour or day. Make products for your own brand without owning a factory.

**Live:** https://memetochondria1-byte.github.io/shilposhare/

## Run locally

No build step is needed.

```powershell
git clone https://github.com/memetochondria1-byte/shilposhare.git
cd shilposhare
py -m http.server 8000
```

Open http://localhost:8000 in your browser.

## Demo mode

Open `app.html` (or visit `https://memetochondria1-byte.github.io/shilposhare/app.html`) to explore the browser-based demo app. On first visit, the app adds 12 sample factories and their machines to IndexedDB. Demo accounts:

| Role | Email | Password |
|---|---|---|
| Factory owner | owner@demo.com | demo1234 |
| Entrepreneur | buyer@demo.com | demo1234 |
| Admin | admin@demo.com | demo1234 |

Demo data, uploaded image blobs, and session state stay in this browser. Use **Reset demo data** in the app footer to restore the seed. Do not use real passwords or sensitive personal information in this prototype.

## Where to add Supabase later

The UI should call only `js/data/api.js`. Keep its exported async method names and return shapes stable, then implement `js/data/supabase-adapter.js` with the same contract and switch `DATA_MODE` in `api.js` from `local` to `supabase`. The current Phase 1 local adapter stores structured records and image blobs in IndexedDB; only the session and language preference use localStorage. Never access browser storage from page/UI modules.
