<div align="center">

<img src="assets/banner.svg" alt="WrenPdf Banner" width="100%" />

<br /><br />

[![Release v1.0.0](https://img.shields.io/badge/Release-v1.0.0-0a0a0a?style=for-the-badge)](https://github.com/PhoPhuc/WrenPdf/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-171717?style=for-the-badge)](manifest.json)
[![Browsers](https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-262626?style=for-the-badge)](#installation)
[![Non-Commercial](https://img.shields.io/badge/Personal%20%26%20Non--Commercial-525252?style=for-the-badge)](#english)

<br />

**[Download Latest Release (ZIP)](https://github.com/PhoPhuc/WrenPdf/releases/latest)** &nbsp;&middot;&nbsp; [English](#english) &nbsp;&middot;&nbsp; [Tiếng Việt](#tiếng-việt) &nbsp;&middot;&nbsp; [Architecture](#architecture--kiến-trúc) &nbsp;&middot;&nbsp; [Structure](#project-structure--cấu-trúc-thư-mục)

</div>

---

# WrenPdf — Free Scribd Downloader & Studocu PDF Extension

**WrenPdf** is a free, open-source Manifest V3 Chrome extension acting as a **Scribd downloader / Scribd to PDF tool** and **Studocu PDF exporter & cookie reset helper**.

## English

> [!IMPORTANT]
> **Personal & Non-Commercial Project Disclaimer**
>
> **WrenPdf** is an independent personal project created strictly for educational study, Chrome Manifest V3 extension engineering research, and personal utility. **It is NOT intended for commercial use, resale, monetization, or distribution for profit in any form.**
>
> Users are solely responsible for complying with the terms of service and copyright laws of any websites they visit.

### Platform Capabilities

| Platform | Export Mode | Key Capabilities |
| --- | --- | --- |
| **Studocu** (`studocu.com`, `studocu.vn`) | **Native Print PDF** | Isolates document pages, preserves selectable text where available, applies exact per-page `@media print` sizing, offers 4 scroll speeds, and restores original DOM cleanly. |
| **Scribd** (`scribd.com` & embedded `embeds/*/content`) | **Direct Background PDF** *(default)* + **Native Print** *(fallback)* | Builds PDFs offscreen with zero scrolling, supports multi-document queues, decodes custom glyph fonts back to selectable text, and keeps browser print as a fallback. |
| **Both Platforms** | **Session & Retry Tools** | Multi-layer cookie + site-data reset (`cookies`, `browsingData`, `localStorage`, `sessionStorage`) with cache-bypass reload, plus an automatic **3-attempt retry alert** with one-click reset. |

### Installation

1. **Recommended:** Download `WrenPdf-v1.0.0.zip` from **[Releases](https://github.com/PhoPhuc/WrenPdf/releases/latest)** and extract it.
   <br />*Or clone the repository:*
   ```bash
   git clone https://github.com/PhoPhuc/WrenPdf.git
   ```
2. Open Chrome, Edge, or Brave and go to `chrome://extensions`.
3. Turn on **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the extracted `WrenPdf` folder.
5. Open a document on **Studocu** or **Scribd** and click the **WrenPdf** toolbar icon.

<details>
<summary><strong>Technical Approach & Module Breakdown (English)</strong></summary>

<br />

| Module | Files | Technical Solution |
| --- | --- | --- |
| **Manifest V3** | `manifest.json` | Scoped `host_permissions` for Studocu/Scribd and minimal permissions (`activeTab`, `browsingData`, `cookies`, `downloads`, `offscreen`, `scripting`, `storage`, `tabs`, `webNavigation`). |
| **Service Worker** | `background.js` | Orchestrates the Offscreen Document (`builder.html`), persists job state in `chrome.storage.session`, dispatches `chrome.downloads`, and runs multi-layer cookie/storage cleanup. |
| **Scribd Direct Engine** | `scribd-direct.js`, `builder.html`, `builder.css`, `builder.js`, `font-outline-decoder.js`, `glyph-fingerprints.js` | Extracts the page manifest, CSRF/document token, and font stylesheets from Scribd or third-party embedded previews; renders pages concurrently offscreen, decodes custom font outlines into selectable text, and assembles a PDF blob. |
| **Native Print Engines** | `native-print.js`, `native-print.css`, `scribd-print.js` | Hydrates lazy-loaded pages at user-selected speed, isolates the document container from page UI/ads, injects matched `@page` rules to prevent blank pages, calls `window.print()`, and restores DOM snapshots. |
| **Deep Session Reset** | `background.js` (`clearSiteCookies`) | Scans every `chrome.cookies.getAllCookieStores()` including partitioned cookies (`partitionKey: {}`), removes across `https:`/`http:`, clears origin data via `chrome.browsingData.remove`, clears active tab `sessionStorage`/`localStorage`, and reloads with `{ bypassCache: true }`. |
| **Monochrome Popup UI** | `popup.html`, `popup.css`, `popup.js` | Auto-detects Studocu, Scribd, and embedded Scribd iframes; monochrome CSS token system, GPU-only `transform`/`opacity` animations, instant `:focus-visible`, `prefers-reduced-motion`, and 3-attempt retry guard. |

</details>

---

## Tiếng Việt

> [!IMPORTANT]
> **Tuyên bố miễn trừ trách nhiệm — Dự án cá nhân, phi thương mại**
>
> **WrenPdf** là dự án cá nhân được phát triển thuần túy cho mục đích học tập, nghiên cứu kỹ thuật tiện ích trình duyệt (Chrome Extension Manifest V3) và sử dụng cá nhân. **Dự án hoàn toàn KHÔNG nhằm mục đích thương mại, thu phí, mua bán hay kinh doanh dưới bất kỳ hình thức nào.**
>
> Người dùng tự chịu trách nhiệm tuân thủ điều khoản sử dụng và quy định bản quyền của các nền tảng liên quan khi sử dụng công cụ này.

### Tính năng theo nền tảng

| Nền tảng | Chế độ xuất | Khả năng chính |
| --- | --- | --- |
| **Studocu** (`studocu.com`, `studocu.vn`) | **In PDF gốc** | Tách khung tài liệu sạch, giữ lớp chữ chọn được khi khả dụng, khớp khổ `@media print` từng trang, 4 mức tốc độ cuộn nạp và khôi phục nguyên trạng trang sau khi in. |
| **Scribd** (`scribd.com` & khung nhúng `embeds/*/content`) | **Tải PDF trực tiếp** *(mặc định)* + **In PDF** *(dự phòng)* | Dựng PDF chạy nền trong Offscreen Document không cần cuộn, hỗ trợ hàng đợi nhiều tài liệu, giải mã font tùy chỉnh để giữ chữ bôi đen, kèm chế độ in trình duyệt dự phòng. |
| **Cả hai nền tảng** | **Đặt lại phiên & Cảnh báo 3 lần** | Xóa cookie đa lớp + dữ liệu trang (`cookies`, `browsingData`, `localStorage`, `sessionStorage`) và tải lại bỏ qua cache; tự động hiện cảnh báo + nút xóa ngay khi thử tải cùng 1 file từ **3 lần** trở lên. |

### Hướng dẫn cài đặt

1. **Khuyên dùng:** Tải file `WrenPdf-v1.0.0.zip` tại mục **[Releases](https://github.com/PhoPhuc/WrenPdf/releases/latest)** rồi giải nén.
   <br />*Hoặc clone trực tiếp từ Git:*
   ```bash
   git clone https://github.com/PhoPhuc/WrenPdf.git
   ```
2. Mở Chrome, Edge hoặc Brave và truy cập `chrome://extensions`.
3. Bật **Developer mode** (Chế độ nhà phát triển) ở góc trên bên phải.
4. Bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục `WrenPdf` vừa giải nén.
5. Mở một tài liệu trên **Studocu** hoặc **Scribd**, sau đó bấm vào biểu tượng **WrenPdf** trên thanh công cụ.

<details>
<summary><strong>Hướng giải quyết kỹ thuật chi tiết (Tiếng Việt)</strong></summary>

<br />

| Thành phần | Tệp nguồn | Cơ chế xử lý |
| --- | --- | --- |
| **Manifest V3** | `manifest.json` | Giới hạn `host_permissions` cho Studocu/Scribd và chỉ khai báo các quyền cần thiết (`activeTab`, `browsingData`, `cookies`, `downloads`, `offscreen`, `scripting`, `storage`, `tabs`, `webNavigation`). |
| **Service Worker** | `background.js` | Điều phối vòng đời Offscreen Document (`builder.html`), lưu tiến trình vào `chrome.storage.session`, tải tệp qua `chrome.downloads` và chạy cơ chế xóa cookie/dữ liệu đa lớp. |
| **Bộ dựng PDF Scribd** | `scribd-direct.js`, `builder.html`, `builder.css`, `builder.js`, `font-outline-decoder.js`, `glyph-fingerprints.js` | Đọc danh sách trang, CSRF/document token và stylesheet font từ trang Scribd hoặc iframe nhúng; dựng trang song song chạy nền, giải mã đường nét glyph font tùy chỉnh về văn bản chọn được và ghép thành tệp PDF. |
| **Engine In PDF gốc** | `native-print.js`, `native-print.css`, `scribd-print.js` | Cuộn nạp nội dung lazy-load theo tốc độ đã chọn, cô lập container tài liệu khỏi quảng cáo/UI, chèn quy tắc `@page` khớp kích thước tránh trang trắng thừa, gọi `window.print()` và hoàn nguyên DOM gốc. |
| **Xóa cookie & phiên đa lớp** | `background.js` (`clearSiteCookies`) | Quét toàn bộ `chrome.cookies.getAllCookieStores()` gồm cả cookie phân vùng (`partitionKey: {}`), xóa theo cả `https:`/`http:`, dọn dữ liệu origin bằng `chrome.browsingData.remove`, xóa `sessionStorage`/`localStorage` trên tab đang mở và tải lại với `{ bypassCache: true }`. |
| **Giao diện Popup trắng đen** | `popup.html`, `popup.css`, `popup.js` | Tự nhận diện Studocu, Scribd và iframe Scribd nhúng; hệ thống CSS token trắng đen 2026, animation GPU `transform`/`opacity`, hỗ trợ `prefers-reduced-motion` và bộ đếm cảnh báo 3 lần. |

</details>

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

<details>
<summary><strong>View file tree / Xem cây thư mục</strong></summary>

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
├── icons/                    # Monochrome PNG extension icons (16, 32, 48, 128px)
└── assets/                   # README monochrome SVG hero banner
```

</details>

---

## FAQ & Search Topics / Câu hỏi thường gặp & Từ khóa

<details>
<summary><strong>FAQ: How to export Scribd & Studocu documents to PDF (EN / VI)</strong></summary>

<br />

- **How does WrenPdf work as a Scribd download tool?**
  Open any Scribd document (`/doc/`, `/document/`) or embedded preview (`scribd.com/embeds/*/content`), click the **WrenPdf** icon, and choose **Direct Download** to assemble a PDF in the background with selectable text — or use **Print PDF** as a fallback.
- **How do I export Studocu documents to PDF or reset a session?**
  Open any Studocu document (`studocu.com`, `studocu.vn`), adjust the scroll speed if needed, and click **In PDF**. If the page fails to load properly or hits a session limit, click **Clear Cookies & Reload** to wipe Studocu cookies and site storage cleanly.
- **Làm sao tải tài liệu Scribd / Studocu miễn phí sang PDF?**
  Cài đặt **WrenPdf** (extension miễn phí, mã nguồn mở, không thương mại) theo hướng dẫn phía trên, mở trang tài liệu Scribd hoặc Studocu rồi bấm **Tải toàn bộ trang (PDF)** hoặc **In PDF**. Nếu tải lặp lại 3 lần không thành công, extension sẽ tự nhắc bấm **Xóa cookie & tải lại ngay**.

</details>

<details>
<summary><strong>Keywords / Từ khóa liên quan</strong></summary>

<br />

`scribd downloader` · `scribd download tool` · `scribd download free` · `scribd to pdf` · `scribd pdf downloader extension` · `scribd preview to pdf` · `studocu free` · `studocu downloader` · `studocu to pdf` · `studocu pdf extension` · `studocu clear cookies` · `tải tài liệu scribd miễn phí` · `tải tài liệu studocu miễn phí` · `xóa cookie studocu` · `chrome extension manifest v3`

</details>
