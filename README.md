<div align="center">

<img src="assets/banner.svg" alt="WrenPdf banner" width="100%" />

<br /><br />

[![Latest Release](https://img.shields.io/github/v/release/PhoPhuc/WrenPdf?style=for-the-badge&color=0a0a0a&labelColor=171717)](https://github.com/PhoPhuc/WrenPdf/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-262626?style=for-the-badge)](manifest.json)
[![Chromium](https://img.shields.io/badge/Chrome%20%7C%20Edge%20%7C%20Brave-404040?style=for-the-badge)](#quick-start)
[![Non-Commercial](https://img.shields.io/badge/Personal%20%26%20Non--Commercial-525252?style=for-the-badge)](#disclaimer)

<br />

[Download v1.0.0](https://github.com/PhoPhuc/WrenPdf/releases/latest) &nbsp;|&nbsp; [Quick start](#quick-start) &nbsp;|&nbsp; [How it works](#how-it-works) &nbsp;|&nbsp; [Permissions](#permissions) &nbsp;|&nbsp; [Tiếng Việt](#tiếng-việt)

</div>

## Overview

WrenPdf is a Chrome Manifest V3 extension for exporting Scribd and Studocu documents to PDF and resetting site sessions. Everything runs locally inside your browser with no external server, no account, and no tracking.

On Scribd (including embedded previews under `scribd.com/embeds/*/content`), it builds PDFs in the background using an Offscreen Document so you do not have to scroll through the page. It also decodes custom glyph fonts when available to keep text selectable, supports queueing multiple documents, and keeps a browser print mode as a fallback.

On Studocu (`studocu.com` and `studocu.vn`), it scrolls pages to trigger lazy loading at one of four speeds, isolates the document container with matched `@media print` page sizes, and restores the page DOM once you close the print dialog.

Both sites include a cookie and site-data reset button that clears cookies across all cookie stores (including partitioned CHIPS cookies), wipes `localStorage`, `sessionStorage`, `IndexedDB`, and `CacheStorage`, and reloads the tab bypassing cache. If you try exporting the same document three times, the popup shows a notice with a button to clear cookies and reload immediately.

> [!IMPORTANT]
> <a id="disclaimer"></a>Personal, non-commercial project
>
> WrenPdf is a personal project built for learning Chrome Manifest V3 development and personal use. It is not commercial software, is not affiliated with Scribd or Studocu, and is not intended for sale or monetization. You are responsible for respecting copyright and the terms of service of the sites you visit.

## Quick start

1. Download `WrenPdf-v1.0.0.zip` from [Releases](https://github.com/PhoPhuc/WrenPdf/releases/latest) and extract it, or clone the repo:
   ```bash
   git clone https://github.com/PhoPhuc/WrenPdf.git
   ```
2. Open `chrome://extensions` in Chrome, Edge, or Brave and turn on Developer mode.
3. Click Load unpacked and select the `WrenPdf` folder.
4. Open a document on Scribd or Studocu, then click the WrenPdf icon in your toolbar.

## What it supports

| Feature | Studocu (`studocu.com`, `studocu.vn`) | Scribd (`scribd.com` and embeds) |
| --- | --- | --- |
| Background PDF download | Not used | Default mode, no scrolling, supports queue |
| Selectable text | Kept via native text layer | Decoded from custom font outlines when possible |
| Browser print to PDF | Default mode, 4 scroll speeds | Fallback tab |
| Restore page after print | Automatic and manual button | Automatic and manual button |
| Clear cookies and site data | Yes, with cache-bypass reload | Yes, reloads and re-detects frames |
| 3-attempt retry notice | Yes | Yes |

## How it works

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
<summary>Files and modules</summary>

<br />

| File | Role |
| --- | --- |
| `manifest.json` | Manifest V3 config, host permissions, and content script rules. |
| `background.js` | Service worker handling the Offscreen Document (`builder.html`), progress state in `chrome.storage.session`, `chrome.downloads`, and cookie/storage cleanup. |
| `popup.html`, `popup.css`, `popup.js` | Monochrome popup UI, site detection, mode switching, and the 3-attempt retry counter in `chrome.storage.local`. |
| `scribd-direct.js` | Reads Scribd page manifests, CSRF/document tokens, and font stylesheets. |
| `builder.html`, `builder.css`, `builder.js` | Hidden Offscreen Document that renders pages concurrently and assembles the PDF blob. |
| `font-outline-decoder.js`, `glyph-fingerprints.js` | Decodes obfuscated Scribd font outlines back into copyable text. |
| `native-print.js`, `native-print.css` | Studocu scroll hydration and print isolation styles. |
| `scribd-print.js` | Fallback print script for Scribd viewer frames. |

</details>

## Permissions

WrenPdf runs locally and does not send page data anywhere. These permissions are used only for the features listed below:

| Permission | Purpose |
| --- | --- |
| `tabs`, `webNavigation` | Check the active Studocu or Scribd URL and find embedded Scribd viewer frames. |
| `scripting`, `activeTab` | Inject print scripts/styles on demand and clear `sessionStorage` on the open tab. |
| `offscreen`, `downloads` | Build Scribd PDFs in an Offscreen Document and trigger the browser Save dialog. |
| `cookies`, `browsingData` | Remove standard and partitioned (CHIPS) cookies plus origin storage when you click Clear Cookies. |
| `storage` | Store background download progress (`storage.session`) and per-document retry counts (`storage.local`). |

## FAQ

<details>
<summary>How do I download a Scribd document to PDF?</summary>

Open a Scribd document (`/doc/` or `/document/`) or an embedded preview (`scribd.com/embeds/*/content`), click the WrenPdf icon, and click the download button. The extension fetches and renders the pages in the background without scrolling. If direct download does not work on a particular page, switch to the Print PDF tab.

</details>

<details>
<summary>How do I export a Studocu document or clear cookies when a page gets stuck?</summary>

Open a document on `studocu.com` or `studocu.vn`, pick a scroll speed, and click In PDF. If pages stop loading or hit a view limit, click Clear Cookies & Reload. WrenPdf removes Studocu cookies across all cookie stores, clears origin storage, and reloads bypassing cache. After three export attempts on the same link, a reminder banner appears at the top of the popup.

</details>

## Tiếng Việt

WrenPdf là tiện ích mở rộng trình duyệt (Chrome Manifest V3) giúp xuất tài liệu trên Scribd và Studocu ra file PDF và xóa cookie phiên truy cập. Mọi thao tác đều chạy trực tiếp trên máy của bạn, không qua máy chủ trung gian, không cần tài khoản và không thu thập dữ liệu.

> [!IMPORTANT]
> Dự án cá nhân, không nhằm mục đích thương mại
>
> WrenPdf là dự án cá nhân được viết để học tập về Chrome Extension Manifest V3 và phục vụ nhu cầu sử dụng cá nhân. Dự án không thương mại hóa, không thu phí và không liên kết với Scribd hay Studocu. Người dùng tự chịu trách nhiệm tuân thủ điều khoản sử dụng và bản quyền của các trang web mình truy cập.

### Tính năng chính

Trên Scribd (kể cả các khung nhúng `scribd.com/embeds/*/content`), WrenPdf dựng file PDF chạy nền trong Offscreen Document mà không cần cuộn trang, hỗ trợ xếp hàng nhiều tài liệu và giải mã font tùy chỉnh để giữ chữ bôi đen. Nếu cần, bạn vẫn có thể chuyển sang tab In PDF dự phòng.

Trên Studocu (`studocu.com` và `studocu.vn`), tiện ích tự cuộn nạp trang theo 4 mức tốc độ (Chậm, Vừa, Nhanh, Rất nhanh), tách riêng khung tài liệu khớp khổ giấy in và khôi phục lại trang gốc sau khi đóng hộp thoại in.

Cả hai trang đều có nút xóa cookie và tải lại. Nút này xóa cookie trên mọi cookie store (kể cả cookie phân vùng CHIPS), dọn `localStorage`, `sessionStorage`, `IndexedDB`, `CacheStorage` rồi tải lại trang bỏ qua cache. Khi bạn thử tải cùng một tài liệu 3 lần, popup sẽ hiện thông báo nhắc xóa cookie và tải lại ngay.

### Cài đặt nhanh

1. Tải file `WrenPdf-v1.0.0.zip` ở trang [Releases](https://github.com/PhoPhuc/WrenPdf/releases/latest) rồi giải nén, hoặc chạy `git clone https://github.com/PhoPhuc/WrenPdf.git`.
2. Mở `chrome://extensions` trên Chrome, Edge hoặc Brave và bật Developer mode.
3. Bấm Load unpacked rồi chọn thư mục `WrenPdf`.
4. Mở một tài liệu trên Scribd hoặc Studocu và bấm biểu tượng WrenPdf trên thanh công cụ.
