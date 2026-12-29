/**
 * ============================================================================
 * PHARMACY CONFIGURATION FILE (EDIT THIS FILE TO CUSTOMIZE YOUR PHARMACY)
 * ============================================================================
 * Update the values below with your actual pharmacy, drug license, and
 * registered pharmacist details. No HTML or CSS changes are needed.
 */

window.PHARMACY_CONFIG = {
  // 1. Basic Pharmacy Identity
  pharmacyName: "Sri Siddheshwar Medicals",
  // Set to "hospital" for Hospital & In-Patient Pharmacy (shows Manufacturer, Brand, Generic, PTR, PTC/MRP, Status)
  // Set to "retail" for Retail Pharmacy (shows Brand, Generic, Manufacturer, Pack Size, Status, MRP)
  pharmacyType: "hospital",
  pharmacyTypeLabel: "Hospital & In-Patient Pharmacy",
  tagline: "Trusted Hospital & Clinical Healthcare • Genuine Medicines 24×7",

  // 2. Contact & Location
  phoneDisplay: "+91 98450 12345",
  phoneHref: "+919845012345",
  // WhatsApp number in international format without '+' or spaces
  whatsappNumber: "919845012345",
  whatsappPrefill: "Hello Sri Siddheshwar Medicals, I would like to check medicine availability.",
  emergencyPhoneDisplay: "+91 98450 99108",
  emergencyPhoneHref: "+919845099108",
  email: "care@srisiddheshwarmedicals.in",
  operatingHours: "Mon–Sun: 24 Hours (In-Patient & Emergency) • Counter: 7:00 AM – 11:00 PM",
  address: "Ground Floor, Sri Siddheshwar Hospital Annexe, 42 Station Road, Vijayapura, Karnataka – 586101",
  googleMapsUrl: "https://maps.google.com/?q=Vijayapura+Karnataka+586101",

  // 3. Brand Color (CSS Hex)
  primaryColor: "#0F766E", // Medical Teal

  // 4. Statutory Drug License Information
  licenses: {
    holderName: "Dr. Rajeshwari M. Kulkarni (Proprietor & Authorized Signatory)",
    form20: {
      label: "Form 20 (Retail Drug License)",
      number: "KA-VJP-20-104829",
      validUntil: "31 Dec 2028",
      status: "Active"
    },
    form21: {
      label: "Form 21 (Biologicals & Schedule C/C1)",
      number: "KA-VJP-21-104830",
      validUntil: "31 Dec 2028",
      status: "Active"
    },
    other: {
      label: "Form 20F / Hospital Dispensing",
      number: "KA-VJP-20F-00412",
      validUntil: "31 Dec 2028",
      status: "Active"
    },
    gstin: "29AABCS1429B1Z5"
  },

  // 5. Registered Pharmacist Details
  // HOW TO UPLOAD PHARMACIST PHOTO:
  // Place your pharmacist's photo in the /assets/ folder (e.g., assets/pharmacist.jpg)
  // and update photoUrl below to "./assets/pharmacist.jpg" (relative to root).
  pharmacist: {
    fullName: "Ananya S. Patil",
    qualification: "B.Pharm, M.Pharm (Clinical Pharmacy)",
    registrationNumber: "KSPC-REG-48291",
    councilName: "Karnataka State Pharmacy Council",
    photoUrl: "assets/pharmacist-placeholder.svg",
    verifiedBadgeText: "Verified Registered Pharmacist"
  },

  // 6. Weekly Stock Data & Admin Settings
  // Data file path (relative to site root). Replace medicines.json weekly or use the Admin modal.
  stockDataUrl: "medicines.json",
  currencySymbol: "₹",
  // Local Admin Modal passcode for quick on-counter stock updates & JSON/CSV export.
  // Note: For public internet deployments with sensitive edits, replace medicines.json on your server
  // or protect the admin workflow behind server-side authentication.
  adminPasscode: "pharma2026"
};
