# WrenPdf

Extension trình duyệt (Chrome / Edge / Brave — Manifest V3) hỗ trợ xuất, in tài liệu PDF và đặt lại phiên truy cập (xóa cookie & dữ liệu trang) trên **Studocu** và **Scribd** trong một giao diện trắng đen tối giản duy nhất.

> **Tuyên bố miễn trừ trách nhiệm (Disclaimer)**
>
> **WrenPdf là dự án cá nhân được phát triển phục vụ mục đích học tập, nghiên cứu kỹ thuật trình duyệt (Chrome Extension MV3) và sử dụng cá nhân — hoàn toàn KHÔNG nhằm mục đích thương mại, thu phí hay kinh doanh dưới bất kỳ hình thức nào.**
>
> Người dùng tự chịu trách nhiệm tuân thủ điều khoản sử dụng và quyền tác giả của các nền tảng liên quan khi sử dụng công cụ này.

---

## Công dụng

- **Hỗ trợ Studocu (`studocu.com`, `studocu.vn`):**
  - Chuẩn bị bố cục in sạch và xuất tài liệu ra PDF qua hộp thoại In gốc của trình duyệt, giữ lớp văn bản khi khả dụng.
  - Tùy chỉnh 4 mức tốc độ cuộn nạp trang (*Chậm*, *Vừa*, *Nhanh*, *Rất nhanh*) và khôi phục nguyên trạng trang sau khi in.
  - Xóa triệt để cookie và dữ liệu phiên Studocu rồi tải lại trang bỏ qua cache.
- **Hỗ trợ Scribd (`scribd.com` và các trang nhúng `scribd.com/embeds/*/content`):**
  - **Chế độ mặc định — Tải PDF trực tiếp:** dựng file PDF chạy nền bằng Offscreen Document mà không cần cuộn trang, hỗ trợ hàng đợi tải nhiều tài liệu, giải mã font tùy chỉnh và giữ văn bản có thể bôi đen.
  - **Chế độ dự phòng — In PDF trình duyệt:** nạp đầy đủ các trang trong viewer và tách khung in sạch qua `window.print()`.
  - Xóa cookie & dữ liệu phiên Scribd và tự động nhận diện lại khung tài liệu sau khi tải lại trang.
- **Cảnh báo thông minh khi thử lại 3 lần (áp dụng cho cả Studocu và Scribd):**
  - Tự động theo dõi số lần bấm tải/in trên cùng một tài liệu. Khi đạt từ 3 lần trở lên, popup hiển thị cảnh báo kèm nút **Xóa cookie & tải lại ngay** và tự đặt lại bộ đếm sau khi làm sạch.

---

## Hướng giải quyết kỹ thuật

| Thành phần | Tệp nguồn | Cơ chế hoạt động |
| --- | --- | --- |
| **Manifest V3** | `manifest.json` | Khai báo quyền tối thiểu (`activeTab`, `browsingData`, `cookies`, `downloads`, `offscreen`, `scripting`, `storage`, `tabs`, `webNavigation`) và `host_permissions` giới hạn cho Studocu và Scribd. |
| **Service Worker** | `background.js` | Điều phối vòng đời `chrome.offscreen` (`builder.html`), lưu tiến trình tải vào `chrome.storage.session`, xử lý tải tệp qua `chrome.downloads`, và thực thi xóa cookie/dữ liệu phiên đa lớp. |
| **Scribd Direct Builder** | `scribd-direct.js`, `builder.html`, `builder.js`, `font-outline-decoder.js`, `glyph-fingerprints.js` | Đọc manifest trang và token từ khung Scribd/embed, dựng từng trang song song trong Offscreen Document, giải mã glyph font tùy chỉnh để giữ lớp chữ chọn được và xuất thành file PDF. |
| **Native Print Engine** | `native-print.js`, `native-print.css`, `scribd-print.js` | Cuộn nạp nội dung lazy-load theo tốc độ người dùng chọn, cô lập container trang tài liệu, áp dụng `@media print` khớp kích thước từng trang (tránh sinh trang trắng) và khôi phục DOM gốc khi hoàn tất. |
| **Xóa cookie & dữ liệu phiên** | `background.js` (`clearSiteCookies`) | Quét toàn bộ `chrome.cookies.getAllCookieStores()` gồm cả cookie phân vùng (`partitionKey: {}`), xóa theo cả `https:`/`http:`, kết hợp `chrome.browsingData.remove` (`cookies`, `localStorage`, `indexedDB`, `cacheStorage`), dọn `sessionStorage` trên tab đang mở và gọi `chrome.tabs.reload(tabId, { bypassCache: true })`. |
| **Giao diện Popup** | `popup.html`, `popup.css`, `popup.js` | Tự nhận diện Studocu, Scribd hoặc iframe Scribd nhúng; giao diện đơn sắc trắng đen tối giản sử dụng CSS tokens, animation GPU (`transform` / `opacity`) và hỗ trợ `prefers-reduced-motion`. |

---

## Cài đặt (Load Unpacked)

1. Tải mã nguồn về máy (`git clone` hoặc tải file ZIP rồi giải nén).
2. Mở trình duyệt Chrome / Edge / Brave và truy cập `chrome://extensions`.
3. Bật **Developer mode** (Chế độ dành cho nhà phát triển) ở góc trên bên phải.
4. Bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục `WrenPdf`.
5. Mở một tài liệu trên **Studocu** hoặc **Scribd**, sau đó bấm vào biểu tượng **WrenPdf** trên thanh công cụ.

---

## Cấu trúc thư mục

```text
WrenPdf/
├── manifest.json           # Cấu hình Chrome Extension MV3
├── background.js           # Service worker (offscreen builder + xóa cookie/dữ liệu)
├── popup.html / .css / .js # Giao diện popup trắng đen & bộ đếm cảnh báo 3 lần
├── native-print.js / .css  # Engine in PDF cho Studocu
├── scribd-print.js         # Engine in PDF dự phòng cho Scribd
├── scribd-direct.js        # Content script đọc danh sách trang & token Scribd
├── builder.html / .css / .js # Offscreen document dựng PDF nền
├── font-outline-decoder.js # Giải mã đường nét font tùy chỉnh Scribd
├── glyph-fingerprints.js   # Dữ liệu nhận diện glyph
└── icons/                  # Bộ icon PNG (16, 32, 48, 128px)
```
