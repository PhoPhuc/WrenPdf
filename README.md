<div align="center">

<img src="icons/icon128.png" alt="WrenPdf Logo" width="76" height="76" />

# WrenPdf

**A minimalist Manifest V3 browser extension for exporting PDFs and resetting site sessions on Studocu and Scribd.**

![Manifest V3](https://img.shields.io/badge/Manifest-V3-0a0a0a?style=flat-square)
![Browsers](https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge%20%7C%20Brave-262626?style=flat-square)
![Status](https://img.shields.io/badge/Project-Personal%20%26%20Non--Commercial-525252?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.0.0-e5e5e5?style=flat-square&labelColor=0a0a0a)

[Features](#features) &nbsp;/&nbsp; [How It Works](#how-it-works) &nbsp;/&nbsp; [Installation](#installation) &nbsp;/&nbsp; [Project Structure](#project-structure)

</div>

---

> [!IMPORTANT]
> **Personal & Non-Commercial Project Disclaimer**
>
> **WrenPdf** is an independent personal project built strictly for educational study, browser-extension engineering research (Chrome Manifest V3), and personal utility. **It is NOT intended for commercial use, resale, monetization, or distribution for profit in any form.**
>
> Users are solely responsible for complying with the terms of service and copyright laws of any websites they visit.

---

## Features

### Studocu (`studocu.com`, `studocu.vn`)
- **Clean Native PDF Print:** Isolates document pages, preserves selectable text layers where available, and prepares exact per-page `@media print` sizing without blank trailing pages.
- **Adjustable Hydration Speed:** 4-step scroll speed control (*Slow*, *Medium*, *Fast*, *Very Fast*) plus one-click DOM restoration after printing.
- **Deep Session & Cookie Reset:** Clears cookies across all cookie stores (including partitioned CHIPS cookies), wipes origin storage (`localStorage`, `sessionStorage`, `IndexedDB`, `CacheStorage`), and reloads bypassing cache.

### Scribd (`scribd.com` & embedded `scribd.com/embeds/*/content`)
- **Direct Background PDF Export (Default):** Reconstructs pages in a hidden Chrome Offscreen Document without manual scrolling, supports multi-document download queues, decodes custom glyph fonts to preserve selectable text, and saves directly via `chrome.downloads`.
- **Native Print Fallback:** Secondary print mode for Scribd viewer frames when direct extraction is unavailable or browser-native printing is preferred.
- **Deep Session & Cookie Reset:** Clears Scribd cookies and site data, reloads bypassing cache, and automatically re-detects document frames.

### Built-In Safeguards & Interface
- **3-Attempt Retry Guard (Both Platforms):** Tracks repeated export attempts per document URL in `chrome.storage.local`. On the 3rd attempt on the same document, surfaces a high-contrast banner with a one-click **Clear Cookies & Reload Now** action and resets the counter upon cleanup.
- **Monochrome 2026 UI:** High-contrast black-and-white popup interface built on CSS custom properties, 4px spatial rhythm, GPU-only `transform`/`opacity` motion, instant `:focus-visible` states, and full `prefers-reduced-motion` support.

---

## How It Works

```mermaid
flowchart LR
    U[Popup UI] -->|Detect tab & frames| R{Active Site}

    R -->|Studocu| SP[Native Print Engine]
    R -->|Scribd / Embed| SD[Direct PDF Extractor]
    R -->|Scribd Fallback| SF[Scribd Print Engine]

    SD -->|Page manifest & token| SW[Service Worker]
    SW -->|Enqueue job| OD[Offscreen PDF Builder]
    OD -->|Decode fonts & render| PDF[chrome.downloads PDF]

    U -->|Clear Cookies / 3x Alert| SW
    SW -->|cookies + browsingData + storage| RL[Cache-Bypass Reload]
```

### Technical Breakdown

| Module | Files | Approach |
| --- | --- | --- |
| **Extension Manifest** | `manifest.json` | Manifest V3 with scoped `host_permissions` for Studocu and Scribd domains and minimal required APIs (`activeTab`, `browsingData`, `cookies`, `downloads`, `offscreen`, `scripting`, `storage`, `tabs`, `webNavigation`). |
| **Service Worker** | `background.js` | Manages the Offscreen Document lifecycle (`builder.html`), persists job progress in `chrome.storage.session`, dispatches `chrome.downloads`, and executes multi-layer cookie and origin storage cleanup. |
| **Scribd Direct Engine** | `scribd-direct.js`, `builder.html`, `builder.css`, `builder.js`, `font-outline-decoder.js`, `glyph-fingerprints.js` | Extracts the complete page manifest, CSRF/document token, and font stylesheets from Scribd or embedded previews; renders pages concurrently offscreen, decodes custom font outlines back to selectable text, and assembles a downloadable PDF blob. |
| **Native Print Engines** | `native-print.js`, `native-print.css`, `scribd-print.js` | Scrolls pages into view to trigger lazy hydration, isolates the document container from page chrome/ads, injects matched `@page` rules, invokes `window.print()`, and snapshots DOM attributes/classes for clean restoration. |
| **Multi-Layer Session Reset** | `background.js` (`clearSiteCookies`) | Iterates all `chrome.cookies.getAllCookieStores()` with both standard and `partitionKey: {}` queries, removes matching cookies across `https:`/`http:`, clears origin data via `chrome.browsingData.remove`, clears active tab `sessionStorage`/`localStorage`, and reloads with `{ bypassCache: true }`. |
| **Popup Controller** | `popup.html`, `popup.css`, `popup.js` | Detects Studocu, official Scribd pages, and third-party embedded Scribd iframes; handles mode switching, live progress polling, and the 3-attempt retry alert. |

---

## Installation

1. Clone this repository or download and extract the ZIP archive:
   ```bash
   git clone https://github.com/PhoPhuc/WrenPdf.git
   ```
2. Open your Chromium-based browser (`Chrome`, `Edge`, or `Brave`) and navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `WrenPdf` folder.
5. Open any document on **Studocu** or **Scribd**, then click the **WrenPdf** icon in your toolbar.

---

## Project Structure

```text
WrenPdf/
├── manifest.json             # Chrome Extension Manifest V3 configuration
├── background.js             # Service worker: offscreen orchestration & cookie/data cleaner
├── popup.html                # Monochrome popup markup
├── popup.css                 # Design tokens & GPU-accelerated animations
├── popup.js                  # Site detection, mode switching & 3-attempt retry guard
├── native-print.js           # Studocu hydration & native print controller
├── native-print.css          # Studocu print isolation stylesheet
├── scribd-print.js           # Scribd native print fallback content script
├── scribd-direct.js          # Scribd page manifest & token extractor
├── builder.html              # Offscreen document host for background PDF assembly
├── builder.css               # Offscreen renderer stylesheet
├── builder.js                # Concurrent page renderer & PDF builder
├── font-outline-decoder.js   # Custom Scribd font outline decoder
├── glyph-fingerprints.js     # Glyph fingerprint lookup table
└── icons/                    # Monochrome PNG extension icons (16, 32, 48, 128px)
```
