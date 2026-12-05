# IDGen Pro – Smart ID Card Generator

Web app to create professional ID cards for **colleges, events and companies**, one at a time or in bulk from Excel/CSV.

## Features
- Landing page, category home and 3 login/register portals (College, Event, Company)
- Student ID (two-sided, flip view), Faculty ID, Event pass (role colours), Company badge
- QR code on every card with a unique reference ID
- Photo upload, bulk generation from `.xlsx` / `.csv`, sample template download
- Download PNG, download all as ZIP, print

## Run locally
No build step. Open `index.html` in Chrome/Edge/Firefox (internet needed for CDN libraries), or serve it:
```bash
npx serve .        # or: python -m http.server 8000
```

## Tech
HTML, CSS, JavaScript · QRCode.js · html2canvas · SheetJS (xlsx) · JSZip

## Run with the backend (Node.js + Express + MongoDB)
```bash
cd server
npm install
# MongoDB must be running locally (or set MONGO_URI to an Atlas URL)
npm start            # open http://localhost:3000
```
Optional env vars: `PORT`, `MONGO_URI`, `JWT_SECRET`.
With the server on: accounts are stored in MongoDB with bcrypt-hashed passwords and JWT sessions,
every generated card is saved, and `verify.html` checks a card reference against the database.
Without the server the site falls back to localStorage (demo mode).

## API
`POST /api/register` · `POST /api/login` · `POST /api/cards` (auth) · `GET /api/cards` (auth) · `GET /api/verify/:ref`

## Notes
In demo mode (no server) accounts live in `localStorage`, which is not real security.

## Pages
`index.html` → `home.html` → `collegelogin.html` / `eventlogin.html` / `companylogin.html` → `studentid.html`, `facid.html`, `eventid.html`, `companyid.html`

