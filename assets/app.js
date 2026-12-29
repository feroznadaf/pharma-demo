/**
 * ============================================================================
 * MAIN PHARMACY PORTAL APPLICATION
 * Loads pharmacy-config.js and medicines.json, handles mobile/desktop views,
 * instant search/filtering, and local weekly CSV/JSON stock updates.
 * ============================================================================
 */

(function () {
  "use strict";

  const STORAGE_KEY = "pharma_demo_stock_override_v1";
  const cfg = window.PHARMACY_CONFIG || {};

  // Fallback embedded snapshot if opened directly via file:// where fetch() is blocked by browser CORS
  const FALLBACK_STOCK = {
    lastUpdated: "2026-12-29",
    lastUpdatedDisplay: "Tuesday, 29 December 2026",
    medicines: [
      {
        manufacturer: "GlaxoSmithKline (GSK)",
        brandName: "Augmentin 625 Duo",
        genericName: "Amoxycillin 500mg + Clavulanic Acid 125mg",
        packSize: "Strip of 10 Tablets",
        ptr: 158.4,
        ptc: 223.17,
        status: "In Stock",
        schedule: "Schedule H"
      },
      {
        manufacturer: "Alkem Laboratories",
        brandName: "Pan-D Capsule PR",
        genericName: "Pantoprazole 40mg + Domperidone 30mg SR",
        packSize: "Strip of 15 Capsules",
        ptr: 146.5,
        ptc: 204.0,
        status: "In Stock",
        schedule: "Schedule H"
      },
      {
        manufacturer: "Aristo Pharmaceuticals",
        brandName: "Monocef 1g Injection",
        genericName: "Ceftriaxone Sodium IP 1000mg (IV/IM)",
        packSize: "1 Vial + 10ml Sterile Water",
        ptr: 48.2,
        ptc: 67.59,
        status: "In Stock",
        schedule: "Schedule H1"
      },
      {
        manufacturer: "Micro Labs Ltd",
        brandName: "Dolo-650",
        genericName: "Paracetamol IP 650mg",
        packSize: "Strip of 15 Tablets",
        ptr: 24.1,
        ptc: 33.76,
        status: "In Stock",
        schedule: "OTC / Non-Scheduled"
      },
      {
        manufacturer: "Sun Pharmaceutical Industries",
        brandName: "Meronem 1g Injection",
        genericName: "Meropenem IP 1000mg (IV Infusion)",
        packSize: "1 Single-Dose Vial",
        ptr: 890.0,
        ptc: 1245.0,
        status: "Low Stock",
        schedule: "Schedule H1"
      },
      {
        manufacturer: "USV Private Limited",
        brandName: "Glycomet-SR 500",
        genericName: "Metformin Hydrochloride 500mg (Sustained Release)",
        packSize: "Strip of 20 Tablets",
        ptr: 34.8,
        ptc: 48.5,
        status: "In Stock",
        schedule: "Schedule G"
      },
      {
        manufacturer: "Dr. Reddy's Laboratories",
        brandName: "Atorva 20mg",
        genericName: "Atorvastatin IP 20mg",
        packSize: "Strip of 15 Tablets",
        ptr: 152.0,
        ptc: 212.8,
        status: "In Stock",
        schedule: "Schedule H"
      },
      {
        manufacturer: "Cipla Ltd",
        brandName: "Azee 500",
        genericName: "Azithromycin IP 500mg",
        packSize: "Strip of 5 Tablets",
        ptr: 94.6,
        ptc: 131.95,
        status: "Low Stock",
        schedule: "Schedule H1"
      },
      {
        manufacturer: "Cipla Ltd",
        brandName: "Emeset 2ml Injection",
        genericName: "Ondansetron IP 2mg/ml (IV/IM)",
        packSize: "1 Ampoule (2 ml)",
        ptr: 9.85,
        ptc: 13.78,
        status: "In Stock",
        schedule: "Schedule H"
      },
      {
        manufacturer: "Sanofi India Ltd",
        brandName: "Lantus SoloStar Pen",
        genericName: "Insulin Glargine 100 IU/ml (3ml Prefilled Pen)",
        packSize: "1 Prefilled Pen (3 ml)",
        ptr: 512.0,
        ptc: 685.0,
        status: "Out of Stock",
        schedule: "Schedule H (Cold Chain)"
      }
    ]
  };

  const state = {
    stockData: null,
    searchQuery: "",
    filterMode: "all", // "all" | "in-stock"
    isHospital: (cfg.pharmacyType || "hospital").toLowerCase() === "hospital",
    isUsingLocalOverride: false
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDisplayDate(isoDate, fallbackDisplay) {
    if (!isoDate) return fallbackDisplay || "Not specified";
    const parsed = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(parsed.getTime())) return fallbackDisplay || isoDate;
    return parsed.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  }

  function formatPrice(val) {
    const num = Number(val);
    const symbol = cfg.currencySymbol || "₹";
    if (!Number.isFinite(num)) return "—";
    return symbol + num.toFixed(2);
  }

  function statusBadgeClass(status) {
    const s = String(status || "").toLowerCase().trim();
    if (s === "in stock") return "status-in-stock";
    if (s === "low stock") return "status-low-stock";
    return "status-out-of-stock";
  }

  function applyConfigToDOM() {
    if (cfg.primaryColor) {
      document.documentElement.style.setProperty("--brand", cfg.primaryColor);
    }

    const pharmacyName = cfg.pharmacyName || "Pharmacy";
    const typeLabel = cfg.pharmacyTypeLabel || (state.isHospital ? "Hospital & In-Patient Pharmacy" : "Retail Pharmacy");

    document.title = pharmacyName + " | Verified License & Live Medicine Stock";
    $("strip-pharmacy-name").textContent = pharmacyName;
    $("header-pharmacy-name").textContent = pharmacyName;
    $("header-pharmacy-type").textContent = typeLabel;
    $("hero-type-badge").textContent = "Licensed " + typeLabel;
    $("hero-pharmacy-name").textContent = pharmacyName;
    $("hero-tagline").textContent = cfg.tagline || "";

    const telHref = "tel:" + (cfg.phoneHref || "");
    const waUrl = "https://wa.me/" + (cfg.whatsappNumber || "") + "?text=" + encodeURIComponent(cfg.whatsappPrefill || "");
    $("header-call-btn").href = telHref;
    $("hero-call-btn").href = telHref;
    $("hero-whatsapp-btn").href = waUrl;
    $("comp-call-link").href = telHref;
    $("comp-email-link").href = "mailto:" + (cfg.email || "");

    const lic = cfg.licenses || {};
    const f20 = lic.form20 || {};
    const f21 = lic.form21 || {};
    const other = lic.other || {};
    const ph = cfg.pharmacist || {};

    $("strip-form20").textContent = "Form 20: " + (f20.number || "N/A");
    $("strip-form21").textContent = "Form 21: " + (f21.number || "N/A");
    $("qv-pharmacist").textContent = ph.fullName || "Registered Pharmacist";
    $("qv-reg-no").textContent = ph.registrationNumber || "N/A";
    $("qv-licenses").textContent = (f20.number || "N/A") + " / " + (f21.number || "N/A");
    $("qv-hours").textContent = cfg.operatingHours || "";

    $("directory-kicker").textContent = state.isHospital ? "Hospital & In-Patient Inventory" : "Retail Pharmacy Inventory";
    $("pharmacy-mode-pill").textContent = state.isHospital ? "Mode: Hospital (PTR & PTC)" : "Mode: Retail (MRP)";

    // Compliance section
    $("comp-pharmacy-name").textContent = pharmacyName;
    $("comp-address").textContent = cfg.address || "";
    $("comp-maps-link").href = cfg.googleMapsUrl || "#";
    $("comp-hours").textContent = cfg.operatingHours || "";
    $("comp-holder-name").textContent = lic.holderName || "";
    $("comp-gstin").textContent = "GSTIN: " + (lic.gstin || "N/A");

    $("comp-form20-label").textContent = f20.label || "Form 20";
    $("comp-form20-num").textContent = f20.number || "N/A";
    $("comp-form20-valid").textContent = "Valid until " + (f20.validUntil || "N/A");
    $("comp-form20-status").textContent = f20.status || "Active";

    $("comp-form21-label").textContent = f21.label || "Form 21";
    $("comp-form21-num").textContent = f21.number || "N/A";
    $("comp-form21-valid").textContent = "Valid until " + (f21.validUntil || "N/A");
    $("comp-form21-status").textContent = f21.status || "Active";

    $("comp-other-label").textContent = other.label || "Other License";
    $("comp-other-num").textContent = other.number || "N/A";
    $("comp-other-valid").textContent = other.validUntil ? "Valid until " + other.validUntil : "N/A";
    $("comp-other-status").textContent = other.status || "Active";

    const photoEl = $("comp-pharmacist-photo");
    photoEl.src = ph.photoUrl || "assets/pharmacist-placeholder.svg";
    photoEl.onerror = function () {
      photoEl.src = "assets/pharmacist-placeholder.svg";
    };
    $("comp-pharmacist-name").textContent = ph.fullName || "";
    $("comp-pharmacist-qual").textContent = ph.qualification || "";
    $("comp-pharmacist-badge").innerHTML = "&#10003; " + escapeHtml(ph.verifiedBadgeText || "Verified Registered Pharmacist");
    $("comp-pharmacist-reg").textContent = ph.registrationNumber || "";
    $("comp-pharmacist-council").textContent = ph.councilName || "";

    // Footer
    $("footer-pharmacy-name").textContent = pharmacyName;
    $("footer-address").textContent = cfg.address || "";
    $("footer-hours").textContent = cfg.operatingHours || "";
    $("footer-licenses").textContent = "Form 20: " + (f20.number || "N/A") + " • Form 21: " + (f21.number || "N/A");
    $("footer-pharmacist").textContent = "Registered Pharmacist: " + (ph.fullName || "") + " (" + (ph.registrationNumber || "") + ")";
    $("footer-gstin").textContent = "GSTIN: " + (lic.gstin || "N/A");
    $("footer-emergency").textContent = cfg.emergencyPhoneDisplay || cfg.phoneDisplay || "";
    $("footer-emergency").href = "tel:" + (cfg.emergencyPhoneHref || cfg.phoneHref || "");
  }

  function renderTableHeader() {
    const thead = $("stock-table-head");
    if (state.isHospital) {
      thead.innerHTML =
        "<tr>" +
        "<th>Manufacturer Name</th>" +
        "<th>Brand Name</th>" +
        "<th>Generic Name (Composition)</th>" +
        "<th>Price to Retailer (PTR)</th>" +
        "<th>Price to Consumer (PTC / MRP)</th>" +
        "<th>Availability Status</th>" +
        "</tr>";
    } else {
      thead.innerHTML =
        "<tr>" +
        "<th>Brand Name</th>" +
        "<th>Generic Composition</th>" +
        "<th>Manufacturer</th>" +
        "<th>Pack Size</th>" +
        "<th>Stock Status</th>" +
        "<th>MRP</th>" +
        "</tr>";
    }
  }

  function getFilteredMedicines() {
    const list = (state.stockData && Array.isArray(state.stockData.medicines)) ? state.stockData.medicines : [];
    const q = state.searchQuery.trim().toLowerCase();

    return list.filter(function (item) {
      const statusNorm = String(item.status || "").toLowerCase().trim();
      if (state.filterMode === "in-stock" && statusNorm !== "in stock") {
        return false;
      }
      if (!q) return true;
      const haystack = [item.brandName, item.genericName, item.manufacturer, item.schedule]
        .join(" ")
        .toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function renderStockDirectory() {
    const data = state.stockData || FALLBACK_STOCK;
    const displayDate = data.lastUpdatedDisplay || formatDisplayDate(data.lastUpdated);
    $("strip-last-updated").textContent = displayDate;
    $("stock-updated-date").textContent = displayDate;

    $("data-source-note").innerHTML = state.isUsingLocalOverride
      ? "Previewing <strong>local staff update</strong> (remember to download &amp; replace <code>medicines.json</code>)"
      : "Source: <code>" + escapeHtml(cfg.stockDataUrl || "medicines.json") + "</code>";

    const totalCount = Array.isArray(data.medicines) ? data.medicines.length : 0;
    const filtered = getFilteredMedicines();
    $("results-count").textContent = "Showing " + filtered.length + " of " + totalCount + " medicines";

    const tbody = $("stock-table-body");
    const mobileWrap = $("stock-mobile-cards");
    const emptyEl = $("stock-empty-state");

    if (filtered.length === 0) {
      tbody.innerHTML = "";
      mobileWrap.innerHTML = "";
      emptyEl.style.display = "block";
      return;
    }

    emptyEl.style.display = "none";

    // Render Desktop Table Rows
    tbody.innerHTML = filtered
      .map(function (m) {
        const badge = '<span class="status-badge ' + statusBadgeClass(m.status) + '">' + escapeHtml(m.status || "Unknown") + "</span>";
        if (state.isHospital) {
          return (
            "<tr>" +
            "<td>" + escapeHtml(m.manufacturer) + "</td>" +
            '<td><div class="cell-brand">' + escapeHtml(m.brandName) + '</div><div class="cell-sub">' + escapeHtml(m.packSize || "") + (m.schedule ? " • " + escapeHtml(m.schedule) : "") + "</div></td>" +
            "<td>" + escapeHtml(m.genericName) + "</td>" +
            '<td class="cell-price">' + escapeHtml(formatPrice(m.ptr)) + "</td>" +
            '<td class="cell-price cell-price-ptc">' + escapeHtml(formatPrice(m.ptc)) + "</td>" +
            "<td>" + badge + "</td>" +
            "</tr>"
          );
        }
        return (
          "<tr>" +
          '<td><div class="cell-brand">' + escapeHtml(m.brandName) + '</div><div class="cell-sub">' + escapeHtml(m.schedule || "") + "</div></td>" +
          "<td>" + escapeHtml(m.genericName) + "</td>" +
          "<td>" + escapeHtml(m.manufacturer) + "</td>" +
          "<td>" + escapeHtml(m.packSize || "—") + "</td>" +
          "<td>" + badge + "</td>" +
          '<td class="cell-price cell-price-ptc">' + escapeHtml(formatPrice(m.ptc)) + "</td>" +
          "</tr>"
        );
      })
      .join("");

    // Render Mobile Scannable Cards (Zero Horizontal Scroll)
    mobileWrap.innerHTML = filtered
      .map(function (m) {
        const badge = '<span class="status-badge ' + statusBadgeClass(m.status) + '">' + escapeHtml(m.status || "Unknown") + "</span>";
        const priceHtml = state.isHospital
          ? '<div class="med-card-prices">' +
            '<div class="price-box"><div class="price-label">PTR (Retailer)</div><div class="price-value">' + escapeHtml(formatPrice(m.ptr)) + "</div></div>" +
            '<div class="price-box"><div class="price-label">PTC / MRP</div><div class="price-value" style="color:var(--brand-dark);">' + escapeHtml(formatPrice(m.ptc)) + "</div></div>" +
            "</div>"
          : '<div class="med-card-prices">' +
            '<div class="price-box"><div class="price-label">Pack Size</div><div class="price-value" style="font-size:0.85rem;">' + escapeHtml(m.packSize || "—") + "</div></div>" +
            '<div class="price-box"><div class="price-label">MRP</div><div class="price-value" style="color:var(--brand-dark);">' + escapeHtml(formatPrice(m.ptc)) + "</div></div>" +
            "</div>";

        return (
          '<article class="med-card">' +
          '<div class="med-card-top">' +
          '<div><h3 class="med-card-brand">' + escapeHtml(m.brandName) + '</h3>' +
          '<p class="med-card-generic">' + escapeHtml(m.genericName) + "</p></div>" +
          badge +
          "</div>" +
          '<p class="med-card-mfg"><strong>Mfg:</strong> ' + escapeHtml(m.manufacturer) + (m.packSize && state.isHospital ? " • " + escapeHtml(m.packSize) : "") + "</p>" +
          priceHtml +
          "</article>"
        );
      })
      .join("");
  }

  async function loadStockData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsedLocal = JSON.parse(saved);
        if (parsedLocal && Array.isArray(parsedLocal.medicines)) {
          state.stockData = parsedLocal;
          state.isUsingLocalOverride = true;
          renderStockDirectory();
          return;
        }
      }
    } catch (_) {
      // Ignore localStorage parse errors
    }

    try {
      const url = (cfg.stockDataUrl || "medicines.json") + "?v=" + Date.now();
      const resp = await fetch(url, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const json = await resp.json();
      if (!json || !Array.isArray(json.medicines)) throw new Error("Invalid medicines.json format");
      state.stockData = json;
      state.isUsingLocalOverride = false;
    } catch (_) {
      state.stockData = FALLBACK_STOCK;
      state.isUsingLocalOverride = false;
    }

    renderStockDirectory();
  }

  // Simple CSV parser supporting quoted fields
  function parseCsvRows(csvText) {
    const lines = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter(function (l) {
      return l.trim().length > 0;
    });
    if (lines.length < 2) throw new Error("CSV must include a header row and at least one medicine row.");

    function splitRow(row) {
      const out = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '"') {
          if (inQuotes && row[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === "," && !inQuotes) {
          out.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    }

    const headers = splitRow(lines[0]).map(function (h) {
      return h.toLowerCase().replace(/\s+/g, "");
    });

    function colIndex(names) {
      for (let i = 0; i < names.length; i++) {
        const idx = headers.indexOf(names[i]);
        if (idx !== -1) return idx;
      }
      return -1;
    }

    const idxMfg = colIndex(["manufacturer", "manufacturername", "mfg"]);
    const idxBrand = colIndex(["brandname", "brand"]);
    const idxGen = colIndex(["genericname", "generic", "composition", "salt"]);
    const idxPack = colIndex(["packsize", "pack"]);
    const idxPtr = colIndex(["ptr", "pricetoretailer"]);
    const idxPtc = colIndex(["ptc", "mrp", "pricetoconsumer"]);
    const idxStatus = colIndex(["status", "availability", "availabilitystatus"]);
    const idxSchedule = colIndex(["schedule"]);

    if (idxBrand === -1 || idxGen === -1 || idxMfg === -1) {
      throw new Error("CSV headers must include manufacturer, brandName, and genericName.");
    }

    const medicines = [];
    for (let r = 1; r < lines.length; r++) {
      const cols = splitRow(lines[r]);
      if (!cols[idxBrand]) continue;
      medicines.push({
        id: "MED-" + String(r).padStart(3, "0"),
        manufacturer: cols[idxMfg] || "",
        brandName: cols[idxBrand] || "",
        genericName: cols[idxGen] || "",
        packSize: idxPack !== -1 ? cols[idxPack] : "",
        ptr: idxPtr !== -1 ? parseFloat(cols[idxPtr]) || 0 : 0,
        ptc: idxPtc !== -1 ? parseFloat(cols[idxPtc]) || 0 : 0,
        status: idxStatus !== -1 && cols[idxStatus] ? cols[idxStatus] : "In Stock",
        schedule: idxSchedule !== -1 ? cols[idxSchedule] : ""
      });
    }
    return medicines;
  }

  function bindEvents() {
    const searchInput = $("medicine-search");
    const clearBtn = $("clear-search-btn");

    searchInput.addEventListener("input", function (e) {
      state.searchQuery = e.target.value;
      clearBtn.classList.toggle("visible", state.searchQuery.length > 0);
      renderStockDirectory();
    });

    clearBtn.addEventListener("click", function () {
      state.searchQuery = "";
      searchInput.value = "";
      clearBtn.classList.remove("visible");
      searchInput.focus();
      renderStockDirectory();
    });

    $("cta-check-stock").addEventListener("click", function () {
      setTimeout(function () {
        searchInput.focus();
      }, 250);
    });

    document.querySelectorAll(".seg-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".seg-btn").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        state.filterMode = btn.getAttribute("data-filter") || "all";
        renderStockDirectory();
      });
    });

    $("reset-filters-btn").addEventListener("click", function () {
      state.searchQuery = "";
      state.filterMode = "all";
      searchInput.value = "";
      clearBtn.classList.remove("visible");
      document.querySelectorAll(".seg-btn").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-filter") === "all");
      });
      renderStockDirectory();
    });

    // Admin Modal Controls
    const modal = $("admin-modal");
    const lockScreen = $("admin-lock-screen");
    const editorScreen = $("admin-editor-screen");
    const feedback = $("admin-feedback");

    function showFeedback(msg, kind) {
      feedback.textContent = msg;
      feedback.className = "alert-box " + (kind || "");
      feedback.style.display = "block";
    }

    function openModal() {
      modal.classList.add("open");
      $("admin-lock-error").style.display = "none";
      feedback.style.display = "none";
      if (editorScreen.style.display === "grid") {
        syncEditorFromState();
      } else {
        $("admin-passcode-input").focus();
      }
    }

    function closeModal() {
      modal.classList.remove("open");
    }

    function syncEditorFromState() {
      const current = state.stockData || FALLBACK_STOCK;
      $("admin-updated-date").value = current.lastUpdated || new Date().toISOString().slice(0, 10);
      $("admin-json-textarea").value = JSON.stringify(current, null, 2);
    }

    $("open-admin-btn").addEventListener("click", openModal);
    $("footer-admin-btn").addEventListener("click", openModal);
    $("close-admin-btn").addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });

    $("unlock-admin-btn").addEventListener("click", function () {
      const entered = $("admin-passcode-input").value;
      const expected = String(cfg.adminPasscode || "pharma2026");
      if (entered === expected) {
        lockScreen.style.display = "none";
        editorScreen.style.display = "grid";
        syncEditorFromState();
      } else {
        const err = $("admin-lock-error");
        err.textContent = "Incorrect passcode. Check pharmacy-config.js for your staff passcode.";
        err.style.display = "block";
      }
    });

    $("admin-passcode-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") $("unlock-admin-btn").click();
    });

    $("admin-file-input").addEventListener("change", function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const text = String(reader.result || "");
          const isoDate = $("admin-updated-date").value || new Date().toISOString().slice(0, 10);
          let nextObj;
          if (file.name.toLowerCase().endsWith(".csv")) {
            const items = parseCsvRows(text);
            nextObj = {
              lastUpdated: isoDate,
              lastUpdatedDisplay: formatDisplayDate(isoDate),
              updatedBy: (cfg.pharmacist && cfg.pharmacist.fullName) || "Staff",
              medicines: items
            };
          } else {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed)) {
              nextObj = {
                lastUpdated: isoDate,
                lastUpdatedDisplay: formatDisplayDate(isoDate),
                medicines: parsed
              };
            } else if (parsed && Array.isArray(parsed.medicines)) {
              nextObj = parsed;
            } else {
              throw new Error("JSON must contain a 'medicines' array.");
            }
          }
          $("admin-json-textarea").value = JSON.stringify(nextObj, null, 2);
          showFeedback("Loaded " + nextObj.medicines.length + " medicines from " + file.name + ". Click 'Apply & Preview Locally' or 'Download medicines.json'.", "success");
        } catch (err) {
          showFeedback(err.message || "Could not parse uploaded file.", "error");
        }
      };
      reader.readAsText(file);
    });

    function parseEditorPayload() {
      const parsed = JSON.parse($("admin-json-textarea").value);
      if (!parsed || !Array.isArray(parsed.medicines)) {
        throw new Error("JSON must include a 'medicines' array.");
      }
      const isoDate = $("admin-updated-date").value || parsed.lastUpdated || new Date().toISOString().slice(0, 10);
      parsed.lastUpdated = isoDate;
      parsed.lastUpdatedDisplay = formatDisplayDate(isoDate);
      return parsed;
    }

    $("apply-admin-btn").addEventListener("click", function () {
      try {
        const nextObj = parseEditorPayload();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextObj));
        state.stockData = nextObj;
        state.isUsingLocalOverride = true;
        renderStockDirectory();
        showFeedback("Applied " + nextObj.medicines.length + " items to this browser! Download medicines.json to publish for all QR visitors.", "success");
      } catch (err) {
        showFeedback("Invalid JSON: " + err.message, "error");
      }
    });

    $("download-json-btn").addEventListener("click", function () {
      try {
        const nextObj = parseEditorPayload();
        const blob = new Blob([JSON.stringify(nextObj, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "medicines.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showFeedback("Downloaded medicines.json. Replace the file on your server to update the weekly stock.", "success");
      } catch (err) {
        showFeedback("Cannot export invalid JSON: " + err.message, "error");
      }
    });

    $("reset-local-btn").addEventListener("click", function () {
      localStorage.removeItem(STORAGE_KEY);
      state.isUsingLocalOverride = false;
      loadStockData().then(function () {
        syncEditorFromState();
        showFeedback("Local preview cleared. Reloaded from server medicines.json.", "success");
      });
    });
  }

  applyConfigToDOM();
  renderTableHeader();
  bindEvents();
  loadStockData();
})();
