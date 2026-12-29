# Pharmacy Statutory Compliance & Weekly Stock Portal

Mobile-first, zero-build-step pharmacy compliance website built with clean HTML5, CSS, and Vanilla JS.

## Quick Customization Guide

### 1. Update Business, Drug License & Pharmacist Details
Edit [`pharmacy-config.js`](pharmacy-config.js):
- Update `pharmacyName`, `pharmacyType` (`"hospital"` or `"retail"`), `phoneDisplay`, `whatsappNumber`, `address`, `googleMapsUrl`, and `primaryColor`.
- Update `licenses` (Form 20, Form 21, Other/Hospital license, GSTIN, and License Holder name).
- Update `pharmacist` details (`fullName`, `qualification`, `registrationNumber`).

### 2. Upload Pharmacist Photograph
1. Place your pharmacist's photo inside `assets/` (for example `assets/pharmacist.jpg`).
2. In `pharmacy-config.js`, change:
   ```js
   photoUrl: "assets/pharmacist.jpg"
   ```

### 3. Weekly Stock Updates (No HTML/CSS Editing Needed)
Option A — **Direct File Replacement**:
- Edit [`medicines.json`](medicines.json) directly (`lastUpdated`, `lastUpdatedDisplay`, and `medicines` array).

Option B — **Staff Weekly Stock Manager (In-Browser)**:
1. Click **Staff Stock Update** on the website (default passcode in `pharmacy-config.js`: `pharma2026`).
2. Upload an updated CSV (see [`stock-template.csv`](stock-template.csv)) or JSON file, set the **Stock Last Updated Date**, and preview locally.
3. Click **Download medicines.json** and replace the existing `medicines.json` file on your web host.

### 4. Print Billing Counter QR Code Poster
Open `/counter-qr/` (`counter-qr/index.html`) to:
- Verify or customize your live website URL.
- Switch between **A4 Counter Poster** and **A5 Compact Tent**.
- Print / Save as PDF, or download high-resolution PNG/SVG QR codes.
