<div align="center">

<img src="assets/banner.svg" alt="WrenPdf — Minimalist Chrome Extension for Scribd & Studocu PDF Export" width="100%" />

<br /><br />

[![Latest Release](https://img.shields.io/github/v/release/PhoPhuc/WrenPdf?style=for-the-badge&color=0a0a0a&labelColor=171717)](https://github.com/PhoPhuc/WrenPdf/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-262626?style=for-the-badge)](manifest.json)
[![Chromium](https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-404040?style=for-the-badge)](#quick-start)
[![Non-Commercial](https://img.shields.io/badge/Personal%20%26%20Non--Commercial-525252?style=for-the-badge)](#disclaimer)

<br />

**[Download v1.0.0](https://github.com/PhoPhuc/WrenPdf/releases/latest)** &nbsp;&middot;&nbsp; [Quick Start](#quick-start) &nbsp;&middot;&nbsp; [Architecture](#architecture) &nbsp;&middot;&nbsp; [Permissions](#permissions-transparency) &nbsp;&middot;&nbsp; [Tiếng Việt](#tiếng-việt)

</div>

---

## Overview

**WrenPdf** is an open-source, Manifest V3 browser extension for exporting documents to PDF and cleanly resetting site sessions on **Scribd** and **Studocu**.

Built as a unified, zero-bloat alternative to scattered browser scripts and ad-heavy online converters, WrenPdf runs **100% locally in your browser**—no external servers, no telemetry, and no account required.

- **Direct Scribd PDF Reconstruction:** Assembles full Scribd documents and embedded previews (`scribd.com/embeds/*/content`) in a hidden Offscreen Document without manual scrolling, preserving selectable text via custom glyph-outline decoding.
- **Clean Native Print Engine:** Prepares exact per-page `@media print` layouts for **Studocu** (and as a fallback mode for **Scribd**), eliminating overlays, ads, and blank trailing pages while restoring the original DOM on exit.
- **Multi-Layer Session & Cookie Reset:** Clears cookies across all cookie stores (including partitioned CHIPS cookies), origin storage (`localStorage`, `IndexedDB`, `CacheStorage`), and active tab `sessionStorage`, then reloads bypassing cache.
- **Smart 3-Attempt Retry Guard:** Tracks repeated export attempts per document across both platforms and surfaces a one-click **Clear Cookies & Reload** prompt on the third attempt.

> [!IMPORTANT]
> <a id="disclaimer"></a>**Personal & Non-Commercial Notice**
>
> WrenPdf is an independent personal project built strictly for educational study, Manifest V3 extension engineering research, and personal productivity. **It is not affiliated with Scribd or Studocu and is strictly non-commercial—no monetization, resale, or commercial distribution.** Users are solely responsible for complying with applicable copyright laws and platform terms of service.

---

## Quick Start

1. Download **`WrenPdf-v1.0.0.zip`** from the **[Latest Release](https://github.com/PhoPhuc/WrenPdf/releases/latest)** and extract the archive (or clone via `git clone https://github.com/PhoPhuc/WrenPdf.git`).
2. Open `chrome://extensions` in Chrome, Edge, or Brave and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted `WrenPdf` directory.
4. Navigate to any document on **Scribd** or **Studocu**, then click the **WrenPdf** icon in your toolbar.

---

## Feature Matrix

| Capability | Studocu (`studocu.com`, `studocu.vn`) | Scribd (`scribd.com` & embeds) |
| --- | --- | --- |
| **Background Direct PDF Export** | — | Default mode (no scrolling, multi-doc queue) |
| **Custom Font & Selectable Text** | Preserved via native text layer | Decoded via glyph outline fingerprints |
| **Native Print PDF Mode** | Default mode (4 scroll hydration speeds) | Built-in fallback tab |
| **DOM Restoration After Print** | Automatic + manual button | Automatic + manual button |
| **Deep Cookie & Storage Reset** | Supported (cache-bypass reload) | Supported (cache-bypass reload + re-detect) |
| **3-Attempt Retry Prompt** | Supported | Supported |

---

## Architecture

WrenPdf separates UI orchestration, background state, and heavy rendering across isolated Manifest V3 contexts so the popup remains responsive and page DOM mutations remain reversible.

```mermaid
flowchart LR
    P[Popup UI] -->|Detect tab & frames| D{Target Site}

    D -->|Studocu| NP[Native Print Engine]
    D -->|Scribd / Embed| SD[Scribd Manifest Extractor]
    D -->|Scribd Fallback| SP[Scribd Print Engine]

    SD -->|Pages, token & fonts| SW[Service Worker]
    SW -->|Queue job| OB[Offscreen PDF Builder]
    OB -->|Decode glyphs & build| DL[chrome.downloads]

    P -->|Session reset / 3x guard| SW
    SW -->|cookies + browsingData + storage| RL[Bypass-Cache Reload]
```

<details>
<summary><strong>Module Breakdown & Project Layout</strong></summary>

<br />

| File | Responsibility |
| --- | --- |
| `manifest.json` | Manifest V3 declaration, scoped host permissions, and content script matching. |
| `background.js` | Ephemeral-safe service worker managing Offscreen Document lifecycle, `chrome.storage.session` progress state, downloads, and multi-layer cookie/storage cleanup. |
| `popup.html` / `popup.css` / `popup.js` | Monochrome 2026 UI using CSS custom properties, GPU-only `transform`/`opacity` transitions, instant `:focus-visible`, `prefers-reduced-motion`, and per-document retry tracking. |
| `scribd-direct.js` | Content script reading Scribd page manifests, CSRF/document tokens, and declared font stylesheets. |
| `builder.html` / `builder.css` / `builder.js` | Chrome Offscreen Document rendering pages concurrently and assembling the downloadable PDF blob. |
| `font-outline-decoder.js` / `glyph-fingerprints.js` | Custom font outline analysis restoring copyable text layers from obfuscated Scribd fonts. |
| `native-print.js` / `native-print.css` | Studocu lazy-hydration controller and isolated `@media print` engine. |
| `scribd-print.js` | Fallback native print engine for Scribd viewer frames. |

</details>

## Permissions Transparency

WrenPdf requests only the minimum Chrome APIs required for local PDF export and session cleanup—no data ever leaves your browser.

| Permission | Why It Is Needed |
| --- | --- |
| `tabs` & `webNavigation` | Detect active Studocu/Scribd URLs and locate embedded Scribd viewer iframes. |
| `scripting` & `activeTab` | Inject print stylesheets/scripts on demand and clear active tab `sessionStorage`. |
| `offscreen` & `downloads` | Assemble Scribd PDFs in a hidden document and save files locally via Chrome's download manager. |
| `cookies` & `browsingData` | Remove standard + partitioned (CHIPS) cookies and origin storage when you trigger a session reset. |
| `storage` | Persist background download progress (`storage.session`) and local 3-attempt retry counts (`storage.local`). |

---

## FAQ

<details>
<summary><strong>How does WrenPdf work as a free Scribd downloader / Scribd to PDF tool?</strong></summary>

Open any Scribd document (`/doc/`, `/document/`) or embedded preview (`scribd.com/embeds/*/content`), click **WrenPdf**, and run **Direct Download**. Pages are reconstructed locally in the background without scrolling, preserving selectable text where possible. If a document uses an unsupported layout, switch to the **In PDF** fallback tab.

</details>

<details>
<summary><strong>How do I export Studocu documents to PDF or fix session limits?</strong></summary>

Open a Studocu document (`studocu.com` or `studocu.vn`), choose a scroll speed, and click **In PDF**. If pages fail to load or hit a view/session limit, click **Clear Cookies & Reload**—WrenPdf clears Studocu cookies across all stores, wipes origin storage, and reloads bypassing cache. After 3 attempts on the same document, a one-click reset prompt appears automatically.

</details>

---

## Tiếng Việt

**WrenPdf** là extension trình duyệt mã nguồn mở (Chrome Manifest V3) giúp xuất tài liệu **Scribd** và **Studocu** sang PDF và đặt lại phiên cookie ngay trên máy cá nhân—**chạy hoàn toàn cục bộ (100% local), không gửi dữ liệu ra máy chủ ngoài, không quảng cáo và không thu phí.**

> [!IMPORTANT]
> **Tuyên bố dự án cá nhân & phi thương mại**
>
> WrenPdf được phát triển cho mục đích học tập, nghiên cứu kỹ thuật Chrome Extension Manifest V3 và sử dụng cá nhân. **Dự án hoàn toàn không nhằm mục đích thương mại, không kinh doanh hay liên kết với Scribd hoặc Studocu.** Người dùng tự chịu trách nhiệm tuân thủ điều khoản sử dụng và bản quyền tài liệu.

### Điểm nổi bật

- **Tải tài liệu Scribd sang PDF (mặc định):** dựng file PDF chạy nền trong Offscreen Document mà không cần cuộn trang, hỗ trợ trang nhúng (`embeds/*/content`), có hàng đợi nhiều tài liệu và giải mã font tùy chỉnh để giữ văn bản bôi đen; đi kèm chế độ **In PDF** dự phòng.
- **In PDF gốc cho Studocu:** tự cuộn nạp nội dung với 4 mức tốc độ (*Chậm*, *Vừa*, *Nhanh*, *Rất nhanh*), cô lập khung in khớp kích thước từng trang (tránh sinh trang trắng thừa) và khôi phục trang gốc sau khi in.
- **Xóa cookie & phiên truy cập đa lớp:** xóa cookie trên mọi store (kể cả cookie phân vùng CHIPS), dọn sạch `localStorage`, `sessionStorage`, `IndexedDB`, `CacheStorage` và tải lại trang bỏ qua cache cho cả Studocu lẫn Scribd.
- **Cảnh báo thông minh sau 3 lần thử:** khi bạn tải cùng một tài liệu từ 3 lần trở lên trên Studocu hoặc Scribd, popup tự động hiển thị thông báo kèm nút **Xóa cookie & tải lại ngay**.

### Cài đặt nhanh

1. Tải **`WrenPdf-v1.0.0.zip`** tại **[Bản phát hành mới nhất](https://github.com/PhoPhuc/WrenPdf/releases/latest)** và giải nén (hoặc `git clone https://github.com/PhoPhuc/WrenPdf.git`).
2. Mở `chrome://extensions` trên Chrome, Edge hoặc Brave và bật **Developer mode** (Chế độ nhà phát triển).
3. Bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục `WrenPdf`.
4. Mở tài liệu trên **Scribd** hoặc **Studocu**, sau đó bấm biểu tượng **WrenPdf** trên thanh công cụ để sử dụng.
