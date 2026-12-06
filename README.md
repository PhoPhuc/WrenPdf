<div align="center">

<img src="icons/icon128.png" alt="WrenPdf Logo" width="76" height="76" />

# WrenPdf

**A minimalist Manifest V3 browser extension for exporting PDFs and resetting site sessions on Studocu and Scribd.**
<br />
<sub>Extension Manifest V3 tối giản hỗ trợ xuất PDF và đặt lại phiên truy cập trên Studocu và Scribd.</sub>

![Manifest V3](https://img.shields.io/badge/Manifest-V3-0a0a0a?style=flat-square)
![Browsers](https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge%20%7C%20Brave-262626?style=flat-square)
![Status](https://img.shields.io/badge/Project-Personal%20%26%20Non--Commercial-525252?style=flat-square)
![Version](https://img.shields.io/badge/Version-1.0.0-e5e5e5?style=flat-square&labelColor=0a0a0a)

**Language / Ngôn ngữ:** &nbsp; [English](#english) &nbsp;|&nbsp; [Tiếng Việt](#tiếng-việt) &nbsp;|&nbsp; [Architecture](#architecture--kiến-trúc) &nbsp;|&nbsp; [Project Structure](#project-structure--cấu-trúc-thư-mục)

</div>

---

## English

> [!IMPORTANT]
> **Personal & Non-Commercial Project Disclaimer**
>
> **WrenPdf** is an independent personal project built strictly for educational study, browser-extension engineering research (Chrome Manifest V3), and personal utility. **It is NOT intended for commercial use, resale, monetization, or distribution for profit in any form.**
>
> Users are solely responsible for complying with the terms of service and copyright laws of any websites they visit.

### Features

- **Studocu (`studocu.com`, `studocu.vn`)**
  - **Clean Native PDF Print:** Isolates document pages, preserves selectable text layers where available, and generates matched per-page `@media print` sizing without blank trailing pages.
  - **Adjustable Hydration Speed:** 4-step scroll speed control (*Slow*, *Medium*, *Fast*, *Very Fast*) with one-click DOM restoration after printing.
  - **Deep Session & Cookie Reset:** Clears cookies across all cookie stores (including partitioned CHIPS cookies), wipes origin storage (`localStorage`, `sessionStorage`, `IndexedDB`, `CacheStorage`), and reloads bypassing cache.
- **Scribd (`scribd.com` & embedded `scribd.com/embeds/*/content`)**
  - **Direct Background PDF Export (Default):** Reconstructs pages in a hidden Chrome Offscreen Document without scrolling, supports multi-document queues, decodes custom glyph fonts to preserve selectable text, and saves via `chrome.downloads`.
  - **Native Print Fallback:** Secondary print mode for Scribd viewer frames when direct extraction is unavailable or browser-native printing is preferred.
  - **Deep Session & Cookie Reset:** Clears Scribd cookies and site data, reloads bypassing cache, and automatically re-detects document frames.
- **3-Attempt Retry Guard & Monochrome UI**
  - Tracks export attempts per document URL in `chrome.storage.local` across both platforms. On the 3rd attempt on the same file, displays a high-contrast alert banner with a one-click **Clear Cookies & Reload Now** action and resets the counter upon cleanup.
  - High-contrast black-and-white interface built with CSS design tokens, GPU-only `transform`/`opacity` motion, instant `:focus-visible` outlines, and `prefers-reduced-motion` support.

### Technical Approach

| Module | Files | Approach |
| --- | --- | --- |
| **Extension Manifest** | `manifest.json` | Manifest V3 with scoped `host_permissions` for Studocu and Scribd domains and minimal required APIs (`activeTab`, `browsingData`, `cookies`, `downloads`, `offscreen`, `scripting`, `storage`, `tabs`, `webNavigation`). |
| **Service Worker** | `background.js` | Manages the Offscreen Document lifecycle (`builder.html`), persists job progress in `chrome.storage.session`, triggers `chrome.downloads`, and executes multi-layer cookie/storage cleanup. |
| **Scribd Direct Engine** | `scribd-direct.js`, `builder.html`, `builder.css`, `builder.js`, `font-outline-decoder.js`, `glyph-fingerprints.js` | Reads page manifests, CSRF/document tokens, and font stylesheets from Scribd or embedded previews; renders pages concurrently offscreen, decodes custom font outlines back to selectable text, and builds a downloadable PDF blob. |
| **Native Print Engines** | `native-print.js`, `native-print.css`, `scribd-print.js` | Hydrates lazy-loaded pages at user-selected speed, isolates the document container from page chrome/ads, injects per-size `@page` rules, calls `window.print()`, and restores snapshotted DOM state afterward. |
| **Multi-Layer Session Reset** | `background.js` (`clearSiteCookies`) | Queries all `chrome.cookies.getAllCookieStores()` including `partitionKey: {}`, removes cookies across `https:`/`http:`, clears origin data via `chrome.browsingData.remove`, clears active tab `sessionStorage`/`localStorage`, and reloads with `{ bypassCache: true }`. |
| **Popup Controller** | `popup.html`, `popup.css`, `popup.js` | Auto-detects Studocu, official Scribd pages, and third-party embedded Scribd iframes; manages mode switching, live progress polling, and the 3-attempt retry alert. |

### Installation (Load Unpacked)

1. Clone this repository or download and extract the ZIP archive:
   ```bash
   git clone https://github.com/PhoPhuc/WrenPdf.git
   ```
2. Open Chrome, Edge, or Brave and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `WrenPdf` folder.
5. Open a document on **Studocu** or **Scribd**, then click the **WrenPdf** toolbar icon.

---

## Tiếng Việt

> [!IMPORTANT]
> **Tuyên bố miễn trừ trách nhiệm — Dự án cá nhân, phi thương mại**
>
> **WrenPdf** là dự án cá nhân được phát triển thuần túy cho mục đích học tập, nghiên cứu kỹ thuật tiện ích trình duyệt (Chrome Extension Manifest V3) và sử dụng cá nhân. **Dự án hoàn toàn KHÔNG nhằm mục đích thương mại, thu phí, mua bán hay kinh doanh dưới bất kỳ hình thức nào.**
>
> Người dùng tự chịu trách nhiệm tuân thủ điều khoản sử dụng và quy định bản quyền của các nền tảng liên quan khi sử dụng công cụ này.

### Công dụng

- **Hỗ trợ Studocu (`studocu.com`, `studocu.vn`)**
  - **In PDF gốc sạch:** tách riêng khung tài liệu, giữ lớp văn bản có thể bôi đen khi khả dụng và thiết lập khổ giấy `@media print` khớp từng trang, hạn chế sinh trang trắng thừa.
  - **Tùy chỉnh tốc độ cuộn nạp:** 4 mức tốc độ (*Chậm*, *Vừa*, *Nhanh*, *Rất nhanh*) kèm nút khôi phục nguyên trạng trang sau khi in.
  - **Xóa cookie & phiên truy cập triệt để:** xóa toàn bộ cookie trên mọi store (bao gồm cookie phân vùng CHIPS), dọn sạch `localStorage`, `sessionStorage`, `IndexedDB`, `CacheStorage` và tải lại trang bỏ qua cache.
- **Hỗ trợ Scribd (`scribd.com` và các khung nhúng `scribd.com/embeds/*/content`)**
  - **Tải PDF trực tiếp chạy nền (Mặc định):** dựng file PDF trong Chrome Offscreen Document mà không cần cuộn trang, hỗ trợ hàng đợi nhiều tài liệu, giải mã font tùy chỉnh để giữ văn bản chọn được và lưu qua `chrome.downloads`.
  - **In PDF trình duyệt (Dự phòng):** chế độ in dự phòng cho viewer Scribd khi cần in trực tiếp từ trình duyệt.
  - **Xóa cookie & phiên truy cập triệt để:** xóa cookie và dữ liệu Scribd, tải lại bỏ qua cache và tự động nhận diện lại khung tài liệu.
- **Cảnh báo thử lại 3 lần & Giao diện trắng đen 2026**
  - Tự động đếm số lần bấm tải/in trên cùng một tài liệu (áp dụng cho cả Studocu và Scribd). Khi đạt từ **3 lần** trở lên, hiển thị banner tương phản cao kèm nút **Xóa cookie & tải lại ngay** và tự reset bộ đếm sau khi làm sạch.
  - Giao diện đơn sắc trắng đen tối giản dùng CSS tokens, hiệu ứng GPU mượt mà (`transform`/`opacity`), vòng focus tức thì và hỗ trợ `prefers-reduced-motion`.

### Hướng giải quyết kỹ thuật

| Thành phần | Tệp nguồn | Cơ chế xử lý |
| --- | --- | --- |
| **Manifest V3** | `manifest.json` | Khai báo quyền tối thiểu (`activeTab`, `browsingData`, `cookies`, `downloads`, `offscreen`, `scripting`, `storage`, `tabs`, `webNavigation`) và giới hạn `host_permissions` cho Studocu và Scribd. |
| **Service Worker** | `background.js` | Quản lý vòng đời Offscreen Document (`builder.html`), lưu trạng thái tiến trình vào `chrome.storage.session`, xử lý tải tệp qua `chrome.downloads` và thực thi xóa cookie/dữ liệu đa lớp. |
| **Bộ dựng PDF Scribd** | `scribd-direct.js`, `builder.html`, `builder.css`, `builder.js`, `font-outline-decoder.js`, `glyph-fingerprints.js` | Đọc danh sách trang, CSRF/document token và stylesheet font từ trang Scribd hoặc iframe nhúng; dựng trang song song chạy nền, giải mã đường nét glyph font tùy chỉnh về văn bản chọn được và xuất thành tệp PDF. |
| **Engine In PDF gốc** | `native-print.js`, `native-print.css`, `scribd-print.js` | Cuộn nạp nội dung lazy-load theo tốc độ đã chọn, cô lập container tài liệu khỏi quảng cáo/thanh công cụ, chèn quy tắc `@page` khớp kích thước và hoàn nguyên DOM sau khi in. |
| **Xóa cookie & dữ liệu đa lớp** | `background.js` (`clearSiteCookies`) | Quét toàn bộ `chrome.cookies.getAllCookieStores()` gồm cả `partitionKey: {}`, thử xóa theo cả `https:`/`http:`, xóa dữ liệu origin bằng `chrome.browsingData.remove`, dọn `sessionStorage`/`localStorage` trên tab đang mở và gọi `chrome.tabs.reload(tabId, { bypassCache: true })`. |
| **Điều phối Popup** | `popup.html`, `popup.css`, `popup.js` | Tự nhận diện Studocu, Scribd chính thức và iframe Scribd nhúng; điều phối chuyển tab chế độ, cập nhật tiến trình trực tiếp và cảnh báo 3 lần. |

### Hướng dẫn cài đặt (Load Unpacked)

1. Tải mã nguồn về máy (`git clone` hoặc tải file ZIP rồi giải nén):
   ```bash
   git clone https://github.com/PhoPhuc/WrenPdf.git
   ```
2. Mở trình duyệt Chrome, Edge hoặc Brave và truy cập `chrome://extensions`.
3. Bật **Developer mode** (Chế độ nhà phát triển) ở góc trên bên phải.
4. Bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục `WrenPdf`.
5. Mở một tài liệu trên **Studocu** hoặc **Scribd**, sau đó bấm vào biểu tượng **WrenPdf** trên thanh công cụ.

---

## Architecture / Kiến trúc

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

---

## Project Structure / Cấu trúc thư mục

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
