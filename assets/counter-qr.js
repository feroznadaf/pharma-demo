/**
 * ============================================================================
 * COUNTER QR & A4/A5 PRINTABLE POSTER CONTROLLER
 * ============================================================================
 */
(function () {
  "use strict";

  const cfg = window.PHARMACY_CONFIG || {};
  const lic = cfg.licenses || {};
  const ph = cfg.pharmacist || {};

  function $(id) {
    return document.getElementById(id);
  }

  function defaultPortalUrl() {
    if (window.location.protocol === "file:") {
      return "https://srisiddheshwarmedicals.in";
    }
    // Resolve parent directory of /counter-qr/
    return new URL("../index.html", window.location.href).href.replace(/index\.html$/, "");
  }

  function applyPosterDetails() {
    if (cfg.primaryColor) {
      document.documentElement.style.setProperty("--brand", cfg.primaryColor);
    }

    const name = cfg.pharmacyName || "Pharmacy";
    const typeLabel = cfg.pharmacyTypeLabel || "Hospital & In-Patient Pharmacy";
    document.title = "Counter QR & Compliance Poster | " + name;

    $("qr-header-name").textContent = name;
    $("poster-type").textContent = "Licensed " + typeLabel;
    $("poster-pharmacy-name").textContent = name;
    $("poster-tagline").textContent = cfg.tagline || "";

    const f20 = lic.form20 || {};
    const f21 = lic.form21 || {};
    const other = lic.other || {};

    $("poster-form20").textContent = "Form 20: " + (f20.number || "N/A") + (f20.validUntil ? " (Valid: " + f20.validUntil + ")" : "");
    $("poster-form21").textContent = "Form 21: " + (f21.number || "N/A") + (f21.validUntil ? " (Valid: " + f21.validUntil + ")" : "");
    $("poster-other").textContent = (other.label ? other.label + ": " : "") + (other.number || "N/A");

    $("poster-pharmacist-name").textContent = ph.fullName || "";
    $("poster-pharmacist-qual").textContent = ph.qualification || "";
    $("poster-pharmacist-reg").textContent = "Reg. No: " + (ph.registrationNumber || "");

    $("poster-address").textContent = cfg.address || "";
    $("poster-phone").textContent = "Phone / WhatsApp: " + (cfg.phoneDisplay || "");
    $("poster-hours").textContent = cfg.operatingHours || "";
  }

  function renderQR(url) {
    const cleanUrl = (url || "").trim() || defaultPortalUrl();
    $("poster-url-display").textContent = cleanUrl;
    const container = $("poster-qr-container");
    try {
      const svg = window.PharmacyQR.toSvgString(cleanUrl, 4);
      container.innerHTML = svg;
    } catch (err) {
      container.innerHTML = '<div style="padding:1rem; color:#991b1b; font-size:0.85rem;">' + err.message + "</div>";
    }
  }

  function downloadSvg() {
    const url = $("qr-target-url").value.trim() || defaultPortalUrl();
    const svg = window.PharmacyQR.toSvgString(url, 4);
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pharmacy-counter-qr.svg";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  function downloadPng() {
    const url = $("qr-target-url").value.trim() || defaultPortalUrl();
    const matrix = window.PharmacyQR.generateMatrix(url);
    const qz = 4;
    const scale = 24; // High-res print PNG (~792px - 1080px)
    const totalModules = matrix.length + qz * 2;
    const px = totalModules * scale;

    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (matrix[r][c] === 1) {
          ctx.fillRect((c + qz) * scale, (r + qz) * scale, scale, scale);
        }
      }
    }

    canvas.toBlob(function (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "pharmacy-counter-qr.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    }, "image/png");
  }

  function bindEvents() {
    const urlInput = $("qr-target-url");
    urlInput.value = defaultPortalUrl();
    renderQR(urlInput.value);

    urlInput.addEventListener("input", function () {
      renderQR(urlInput.value);
    });

    document.querySelectorAll("[data-paper]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-paper]").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        const paper = btn.getAttribute("data-paper");
        $("poster-sheet").classList.toggle("size-a5", paper === "a5");
      });
    });

    $("print-poster-btn").addEventListener("click", function () { window.print(); });
    $("print-poster-btn-2").addEventListener("click", function () { window.print(); });
    $("download-qr-png-btn").addEventListener("click", downloadPng);
    $("download-qr-svg-btn").addEventListener("click", downloadSvg);
  }

  applyPosterDetails();
  bindEvents();
})();
