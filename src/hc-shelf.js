(() => {
  if (!window.__hcShelf || document.getElementById("hc-shelf-root")) return;

  const I18N = {
    vi: {
      pillTitle: "Khay lưu trữ",
      title: "Khay lưu trữ sao chép & File",
      subtitle: "Giữ tạm nội dung sao chép và tệp để dùng lại hoặc kéo thả nhanh",
      searchPlaceholder: "Tìm văn bản, liên kết, tên tệp...",
      tabAll: "Tất cả",
      tabClip: "Sao chép",
      tabFile: "Tệp",
      tabPinned: "Đã ghim",
      autoCapture: "Tự động lưu sao chép",
      addFiles: "+ Thêm tệp",
      pasteClip: "Dán Clipboard",
      clearUnpinned: "Xóa chưa ghim",
      dropHint: "Kéo thả tệp vào đây để lưu tạm (hoặc kéo tệp từ dưới ra ngoài)",
      dropActive: "Thả tệp vào để lưu vào khay!",
      empty: "Chưa có mục nào. Hãy sao chép văn bản/ảnh hoặc kéo thả tệp vào đây.",
      copy: "Chép",
      copied: "Đã chép!",
      copyPath: "Chép đường dẫn",
      open: "Mở",
      reveal: "Thư mục",
      saveImg: "Lưu ảnh",
      pin: "Ghim",
      unpin: "Bỏ ghim",
      del: "Xóa",
      missing: "Tệp không còn tồn tại",
      folder: "Thư mục",
      toastAddedFiles: (n) => `Đã lưu ${n} tệp vào khay`,
      toastPasted: "Đã lưu từ Clipboard",
      toastNothingClip: "Clipboard hiện đang trống",
      toastSavedImg: "Đã lưu ảnh PNG",
      toastCleared: "Đã dọn các mục chưa ghim",
      hotkeyHint: "Ctrl+Shift+V"
    },
    en: {
      pillTitle: "Shelf",
      title: "Clipboard & File Shelf",
      subtitle: "Stash copied snippets and files for quick reuse or drag-out",
      searchPlaceholder: "Search text, links, filenames...",
      tabAll: "All",
      tabClip: "Clipboard",
      tabFile: "Files",
      tabPinned: "Pinned",
      autoCapture: "Auto-save clipboard",
      addFiles: "+ Add Files",
      pasteClip: "Paste Clipboard",
      clearUnpinned: "Clear Unpinned",
      dropHint: "Drop files here to stash (or drag files out to any app)",
      dropActive: "Release to stash files!",
      empty: "Shelf is empty. Copy text/images or drop files here.",
      copy: "Copy",
      copied: "Copied!",
      copyPath: "Copy Path",
      open: "Open",
      reveal: "Folder",
      saveImg: "Save PNG",
      pin: "Pin",
      unpin: "Unpin",
      del: "Delete",
      missing: "File missing on disk",
      folder: "Folder",
      toastAddedFiles: (n) => `Stashed ${n} file(s)`,
      toastPasted: "Saved from Clipboard",
      toastNothingClip: "Clipboard is empty",
      toastSavedImg: "Saved PNG image",
      toastCleared: "Cleared unpinned items",
      hotkeyHint: "Ctrl+Shift+V"
    },
    zh: {
      pillTitle: "中转站",
      title: "剪贴板与文件中转站",
      subtitle: "暂存复制内容与文件，随时复用或拖拽发送",
      searchPlaceholder: "搜索文本、链接、文件名...",
      tabAll: "全部",
      tabClip: "剪贴板",
      tabFile: "文件",
      tabPinned: "已置顶",
      autoCapture: "自动记录剪贴板",
      addFiles: "+ 添加文件",
      pasteClip: "粘贴剪贴板",
      clearUnpinned: "清空未置顶",
      dropHint: "拖入文件暂存（或将下方文件拖出到其他应用）",
      dropActive: "松开即可暂存文件！",
      empty: "暂无内容，复制文本/图片或拖入文件即可开始。",
      copy: "复制",
      copied: "已复制！",
      copyPath: "复制路径",
      open: "打开",
      reveal: "所在目录",
      saveImg: "保存图片",
      pin: "置顶",
      unpin: "取消置顶",
      del: "删除",
      missing: "文件已不存在",
      folder: "文件夹",
      toastAddedFiles: (n) => `已暂存 ${n} 个文件`,
      toastPasted: "已从剪贴板保存",
      toastNothingClip: "剪贴板为空",
      toastSavedImg: "已保存图片",
      toastCleared: "已清空未置顶项目",
      hotkeyHint: "Ctrl+Shift+V"
    }
  };

  let state = {
    open: false,
    lang: "vi",
    tab: "all",
    query: "",
    autoCapture: true,
    items: [],
    toast: ""
  };

  let toastTimer = null;

  function t() {
    return I18N[state.lang] || I18N.vi;
  }

  function showToast(msg) {
    state.toast = msg;
    const el = document.getElementById("hc-shelf-toast");
    if (el) {
      el.textContent = msg;
      el.classList.add("show");
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.toast = "";
      const el2 = document.getElementById("hc-shelf-toast");
      if (el2) el2.classList.remove("show");
    }, 2200);
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    let idx = 0;
    let v = bytes;
    while (v >= 1024 && idx < units.length - 1) {
      v /= 1024;
      idx++;
    }
    return `${v < 10 && idx > 0 ? v.toFixed(1) : Math.round(v)} ${units[idx]}`;
  }

  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Inject styles
  const style = document.createElement("style");
  style.textContent = `
    #hc-shelf-root {
      --hcs-bg: rgba(255, 255, 255, 0.94);
      --hcs-surface: #F3F5F8;
      --hcs-card: #FFFFFF;
      --hcs-border: rgba(0, 0, 0, 0.08);
      --hcs-text: #14171F;
      --hcs-muted: rgba(20, 23, 31, 0.56);
      --hcs-accent: #0D84FF;
      --hcs-accent-soft: rgba(13, 132, 255, 0.12);
      --hcs-shadow: 0 18px 48px rgba(15, 23, 42, 0.16);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    html.dark #hc-shelf-root {
      --hcs-bg: rgba(20, 23, 32, 0.95);
      --hcs-surface: #1B1F2B;
      --hcs-card: #222736;
      --hcs-border: rgba(255, 255, 255, 0.09);
      --hcs-text: #F2F4F8;
      --hcs-muted: rgba(242, 244, 248, 0.56);
      --hcs-accent: #3B97FF;
      --hcs-accent-soft: rgba(59, 151, 255, 0.16);
      --hcs-shadow: 0 20px 56px rgba(0, 0, 0, 0.45);
    }
    #hc-shelf-pill {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 2147483000;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 38px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid var(--hcs-border);
      background: var(--hcs-bg);
      color: var(--hcs-text);
      box-shadow: var(--hcs-shadow);
      backdrop-filter: blur(16px);
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
      user-select: none;
    }
    #hc-shelf-pill:hover {
      transform: translateY(-2px);
      border-color: var(--hcs-accent);
    }
    #hc-shelf-pill.drag-over {
      border-color: var(--hcs-accent);
      background: var(--hcs-accent-soft);
      transform: scale(1.04);
    }
    #hc-shelf-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--hcs-accent);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
    }
    #hc-shelf-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483001;
      background: rgba(0, 0, 0, 0.24);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }
    #hc-shelf-backdrop.open {
      opacity: 1;
      pointer-events: auto;
    }
    #hc-shelf-drawer {
      position: fixed;
      top: 10px;
      right: 10px;
      bottom: 10px;
      width: 400px;
      max-width: calc(100vw - 20px);
      z-index: 2147483002;
      display: flex;
      flex-direction: column;
      border-radius: 16px;
      border: 1px solid var(--hcs-border);
      background: var(--hcs-bg);
      color: var(--hcs-text);
      box-shadow: var(--hcs-shadow);
      backdrop-filter: blur(22px);
      transform: translateX(430px);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      overflow: hidden;
    }
    #hc-shelf-drawer.open {
      transform: translateX(0);
    }
    .hcs-header {
      padding: 14px 16px 10px;
      border-bottom: 1px solid var(--hcs-border);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }
    .hcs-title {
      font-size: 15px;
      font-weight: 700;
      line-height: 1.3;
    }
    .hcs-subtitle {
      font-size: 11.5px;
      color: var(--hcs-muted);
      margin-top: 2px;
    }
    .hcs-close {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: none;
      background: transparent;
      color: var(--hcs-muted);
      cursor: pointer;
      font-size: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .hcs-close:hover {
      background: var(--hcs-surface);
      color: var(--hcs-text);
    }
    .hcs-controls {
      padding: 10px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      border-bottom: 1px solid var(--hcs-border);
    }
    .hcs-search {
      width: 100%;
      height: 32px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--hcs-border);
      background: var(--hcs-surface);
      color: var(--hcs-text);
      font-size: 12.5px;
      outline: none;
      box-sizing: border-box;
    }
    .hcs-search:focus {
      border-color: var(--hcs-accent);
    }
    .hcs-tabs {
      display: flex;
      gap: 4px;
    }
    .hcs-tab {
      flex: 1;
      height: 28px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--hcs-muted);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .hcs-tab.active {
      background: var(--hcs-accent-soft);
      color: var(--hcs-accent);
    }
    .hcs-actions-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .hcs-btn {
      height: 27px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid var(--hcs-border);
      background: var(--hcs-card);
      color: var(--hcs-text);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .hcs-btn:hover {
      border-color: var(--hcs-accent);
      color: var(--hcs-accent);
    }
    .hcs-btn-primary {
      background: var(--hcs-accent);
      border-color: var(--hcs-accent);
      color: #fff;
    }
    .hcs-btn-primary:hover {
      color: #fff;
      opacity: 0.92;
    }
    .hcs-toggle-wrap {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      color: var(--hcs-muted);
    }
    .hcs-dropzone {
      margin: 10px 14px 4px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1.5px dashed var(--hcs-border);
      background: var(--hcs-surface);
      color: var(--hcs-muted);
      font-size: 12px;
      text-align: center;
      transition: all 0.15s ease;
    }
    #hc-shelf-drawer.drag-over .hcs-dropzone {
      border-color: var(--hcs-accent);
      background: var(--hcs-accent-soft);
      color: var(--hcs-accent);
      font-weight: 600;
    }
    .hcs-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .hcs-card {
      padding: 10px 11px;
      border-radius: 11px;
      border: 1px solid var(--hcs-border);
      background: var(--hcs-card);
      display: flex;
      flex-direction: column;
      gap: 7px;
      transition: border-color 0.15s ease;
    }
    .hcs-card:hover {
      border-color: var(--hcs-accent);
    }
    .hcs-card.pinned {
      border-left: 3px solid var(--hcs-accent);
    }
    .hcs-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 11px;
      color: var(--hcs-muted);
    }
    .hcs-kind-badge {
      padding: 1px 6px;
      border-radius: 5px;
      background: var(--hcs-surface);
      font-weight: 700;
      font-size: 10.5px;
      text-transform: uppercase;
    }
    .hcs-text-preview {
      font-size: 12.5px;
      line-height: 1.45;
      word-break: break-word;
      display: -webkit-box;
      -webkit-line-clamp: 4;
      -webkit-box-orient: vertical;
      overflow: hidden;
      white-space: pre-wrap;
    }
    .hcs-img-preview {
      max-height: 140px;
      width: 100%;
      object-fit: contain;
      border-radius: 7px;
      background: var(--hcs-surface);
    }
    .hcs-file-row {
      display: flex;
      align-items: center;
      gap: 9px;
      cursor: grab;
    }
    .hcs-file-icon {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: var(--hcs-accent-soft);
      color: var(--hcs-accent);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 800;
      flex-shrink: 0;
      text-transform: uppercase;
    }
    .hcs-file-meta {
      min-width: 0;
      flex: 1;
    }
    .hcs-file-name {
      font-size: 12.5px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .hcs-file-sub {
      font-size: 11px;
      color: var(--hcs-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .hcs-card-actions {
      display: flex;
      gap: 5px;
      flex-wrap: wrap;
    }
    .hcs-mini-btn {
      height: 23px;
      padding: 0 8px;
      border-radius: 6px;
      border: 1px solid var(--hcs-border);
      background: var(--hcs-surface);
      color: var(--hcs-text);
      font-size: 11px;
      cursor: pointer;
    }
    .hcs-mini-btn:hover {
      border-color: var(--hcs-accent);
      color: var(--hcs-accent);
    }
    .hcs-mini-btn.danger:hover {
      border-color: #ef4444;
      color: #ef4444;
    }
    .hcs-empty {
      text-align: center;
      padding: 36px 16px;
      color: var(--hcs-muted);
      font-size: 12.5px;
      line-height: 1.5;
    }
    #hc-shelf-toast {
      position: fixed;
      left: 50%;
      bottom: 24px;
      transform: translateX(-50%) translateY(16px);
      z-index: 2147483005;
      padding: 7px 14px;
      border-radius: 999px;
      background: #14171F;
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: all 0.18s ease;
    }
    #hc-shelf-toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "hc-shelf-root";
  root.innerHTML = `
    <button id="hc-shelf-pill" type="button" title="Ctrl+Shift+V">
      <span>📋</span>
      <span id="hc-shelf-pill-label"></span>
      <span id="hc-shelf-badge">0</span>
    </button>
    <div id="hc-shelf-backdrop"></div>
    <aside id="hc-shelf-drawer" aria-label="Clipboard and File Shelf">
      <div class="hcs-header">
        <div>
          <div class="hcs-title" id="hcs-title"></div>
          <div class="hcs-subtitle" id="hcs-subtitle"></div>
        </div>
        <button class="hcs-close" id="hc-shelf-close" type="button">✕</button>
      </div>
      <div class="hcs-controls">
        <input class="hcs-search" id="hc-shelf-search" type="text" />
        <div class="hcs-tabs">
          <button class="hcs-tab" data-tab="all"></button>
          <button class="hcs-tab" data-tab="clip"></button>
          <button class="hcs-tab" data-tab="file"></button>
          <button class="hcs-tab" data-tab="pinned"></button>
        </div>
        <div class="hcs-actions-bar">
          <div style="display:flex;gap:5px;">
            <button class="hcs-btn hcs-btn-primary" id="hc-shelf-add-files" type="button"></button>
            <button class="hcs-btn" id="hc-shelf-paste" type="button"></button>
          </div>
          <button class="hcs-btn" id="hc-shelf-clear" type="button"></button>
        </div>
        <label class="hcs-toggle-wrap">
          <span id="hc-shelf-auto-label"></span>
          <input id="hc-shelf-auto-chk" type="checkbox" style="accent-color:var(--hcs-accent);width:15px;height:15px;cursor:pointer;" />
        </label>
      </div>
      <div class="hcs-dropzone" id="hc-shelf-dropzone"></div>
      <div class="hcs-list" id="hc-shelf-list"></div>
    </aside>
    <div id="hc-shelf-toast"></div>
  `;
  document.body.appendChild(root);

  const pill = document.getElementById("hc-shelf-pill");
  const backdrop = document.getElementById("hc-shelf-backdrop");
  const drawer = document.getElementById("hc-shelf-drawer");
  const searchInput = document.getElementById("hc-shelf-search");
  const listEl = document.getElementById("hc-shelf-list");
  const dropzoneEl = document.getElementById("hc-shelf-dropzone");
  const autoChk = document.getElementById("hc-shelf-auto-chk");

  function setOpen(val) {
    state.open = val;
    drawer.classList.toggle("open", val);
    backdrop.classList.toggle("open", val);
    if (val) {
      refreshData();
    }
  }

  function filteredItems() {
    const q = state.query.trim().toLowerCase();
    return state.items.filter((item) => {
      if (state.tab === "clip" && item.kind === "file") return false;
      if (state.tab === "file" && item.kind !== "file") return false;
      if (state.tab === "pinned" && !item.pinned) return false;
      if (!q) return true;
      if (item.kind === "text") return item.text.toLowerCase().includes(q);
      if (item.kind === "file") return (item.name + " " + item.path).toLowerCase().includes(q);
      if (item.kind === "image") return "image png".includes(q);
      return true;
    });
  }

  function render() {
    const tr = t();
    document.getElementById("hc-shelf-pill-label").textContent = tr.pillTitle;
    document.getElementById("hc-shelf-badge").textContent = String(state.items.length);
    document.getElementById("hcs-title").textContent = tr.title;
    document.getElementById("hcs-subtitle").textContent = tr.subtitle;
    searchInput.placeholder = tr.searchPlaceholder;
    document.getElementById("hc-shelf-add-files").textContent = tr.addFiles;
    document.getElementById("hc-shelf-paste").textContent = tr.pasteClip;
    document.getElementById("hc-shelf-clear").textContent = tr.clearUnpinned;
    document.getElementById("hc-shelf-auto-label").textContent = `${tr.autoCapture} (${tr.hotkeyHint})`;
    autoChk.checked = state.autoCapture;
    dropzoneEl.textContent = drawer.classList.contains("drag-over") ? tr.dropActive : tr.dropHint;

    const tabMap = { all: tr.tabAll, clip: tr.tabClip, file: tr.tabFile, pinned: tr.tabPinned };
    document.querySelectorAll(".hcs-tab").forEach((btn) => {
      const k = btn.dataset.tab;
      btn.textContent = tabMap[k] || k;
      btn.classList.toggle("active", state.tab === k);
    });

    const items = filteredItems();
    if (items.length === 0) {
      listEl.innerHTML = `<div class="hcs-empty">${escHtml(tr.empty)}</div>`;
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const pinText = item.pinned ? tr.unpin : tr.pin;
        const pinMark = item.pinned ? "📌 " : "";
        const timeStr = formatTime(item.updatedAt);

        if (item.kind === "text") {
          return `
            <div class="hcs-card ${item.pinned ? "pinned" : ""}" data-id="${item.id}">
              <div class="hcs-card-top">
                <span class="hcs-kind-badge">${item.isUrl ? "URL" : "TEXT"}</span>
                <span>${pinMark}${timeStr}</span>
              </div>
              <div class="hcs-text-preview">${escHtml(item.text)}</div>
              <div class="hcs-card-actions">
                <button class="hcs-mini-btn" data-act="copy">${escHtml(tr.copy)}</button>
                ${item.isUrl ? `<button class="hcs-mini-btn" data-act="open">${escHtml(tr.open)}</button>` : ""}
                <button class="hcs-mini-btn" data-act="pin">${escHtml(pinText)}</button>
                <button class="hcs-mini-btn danger" data-act="del">${escHtml(tr.del)}</button>
              </div>
            </div>
          `;
        }

        if (item.kind === "image") {
          return `
            <div class="hcs-card ${item.pinned ? "pinned" : ""}" data-id="${item.id}">
              <div class="hcs-card-top">
                <span class="hcs-kind-badge">IMG ${item.width || ""}×${item.height || ""}</span>
                <span>${pinMark}${timeStr}</span>
              </div>
              <img class="hcs-img-preview" src="${item.preview}" alt="Clipboard image" />
              <div class="hcs-card-actions">
                <button class="hcs-mini-btn" data-act="copy">${escHtml(tr.copy)}</button>
                <button class="hcs-mini-btn" data-act="saveImg">${escHtml(tr.saveImg)}</button>
                <button class="hcs-mini-btn" data-act="pin">${escHtml(pinText)}</button>
                <button class="hcs-mini-btn danger" data-act="del">${escHtml(tr.del)}</button>
              </div>
            </div>
          `;
        }

        const missingHtml = item.exists === false ? `<span style="color:#ef4444;"> • ${escHtml(tr.missing)}</span>` : "";
        const sizeLabel = item.isDir ? tr.folder : formatBytes(item.size);
        return `
          <div class="hcs-card ${item.pinned ? "pinned" : ""}" data-id="${item.id}">
            <div class="hcs-card-top">
              <span class="hcs-kind-badge">${escHtml(item.ext || "FILE")}</span>
              <span>${pinMark}${timeStr}</span>
            </div>
            <div class="hcs-file-row" draggable="true" data-drag-id="${item.id}">
              <div class="hcs-file-icon">${escHtml((item.ext || "FILE").slice(0, 4))}</div>
              <div class="hcs-file-meta">
                <div class="hcs-file-name" title="${escHtml(item.path)}">${escHtml(item.name)}</div>
                <div class="hcs-file-sub">${escHtml(sizeLabel)}${missingHtml}</div>
              </div>
            </div>
            <div class="hcs-card-actions">
              <button class="hcs-mini-btn" data-act="open">${escHtml(tr.open)}</button>
              <button class="hcs-mini-btn" data-act="reveal">${escHtml(tr.reveal)}</button>
              <button class="hcs-mini-btn" data-act="copy">${escHtml(tr.copyPath)}</button>
              <button class="hcs-mini-btn" data-act="pin">${escHtml(pinText)}</button>
              <button class="hcs-mini-btn danger" data-act="del">${escHtml(tr.del)}</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function refreshData() {
    try {
      const data = await window.__hcShelf.getData();
      state.autoCapture = data.autoCapture;
      state.items = data.items || [];
      render();
    } catch (e) {
      console.warn("[hc-shelf] refresh failed:", e);
    }
  }

  // Events
  pill.addEventListener("click", () => setOpen(!state.open));
  backdrop.addEventListener("click", () => setOpen(false));
  document.getElementById("hc-shelf-close").addEventListener("click", () => setOpen(false));

  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    render();
  });

  document.querySelectorAll(".hcs-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      render();
    });
  });

  autoChk.addEventListener("change", async (e) => {
    state.autoCapture = await window.__hcShelf.toggleAutoCapture(e.target.checked);
    render();
  });

  document.getElementById("hc-shelf-add-files").addEventListener("click", async () => {
    const added = await window.__hcShelf.pickFiles();
    if (added > 0) showToast(t().toastAddedFiles(added));
  });

  document.getElementById("hc-shelf-paste").addEventListener("click", async () => {
    const ok = await window.__hcShelf.addFromClipboard();
    showToast(ok ? t().toastPasted : t().toastNothingClip);
  });

  document.getElementById("hc-shelf-clear").addEventListener("click", async () => {
    await window.__hcShelf.clearUnpinned();
    showToast(t().toastCleared);
  });

  listEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const card = btn.closest(".hcs-card");
    const id = card?.dataset.id;
    if (!id) return;
    const act = btn.dataset.act;
    if (act === "copy") {
      if (await window.__hcShelf.copyItem(id)) showToast(t().copied);
    } else if (act === "open") {
      await window.__hcShelf.openItem(id);
    } else if (act === "reveal") {
      await window.__hcShelf.revealItem(id);
    } else if (act === "saveImg") {
      if (await window.__hcShelf.saveImage(id)) showToast(t().toastSavedImg);
    } else if (act === "pin") {
      await window.__hcShelf.togglePin(id);
    } else if (act === "del") {
      await window.__hcShelf.deleteItem(id);
    }
  });

  // Drag-out stashed file from shelf to any window/app
  listEl.addEventListener("dragstart", (e) => {
    const row = e.target.closest("[data-drag-id]");
    if (!row) return;
    e.preventDefault();
    window.__hcShelf.startDrag(row.dataset.dragId);
  });

  // Drag-in files onto drawer or pill
  function bindDropTarget(el, openOnDrop) {
    el.addEventListener("dragover", (e) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) {
        e.preventDefault();
        e.stopPropagation();
        el.classList.add("drag-over");
        if (el === drawer) dropzoneEl.textContent = t().dropActive;
      }
    });
    el.addEventListener("dragleave", () => {
      el.classList.remove("drag-over");
      if (el === drawer) dropzoneEl.textContent = t().dropHint;
    });
    el.addEventListener("drop", async (e) => {
      el.classList.remove("drag-over");
      if (el === drawer) dropzoneEl.textContent = t().dropHint;
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length === 0) return;
      e.preventDefault();
      e.stopPropagation();
      const paths = files
        .map((f) => window.__hcShelf.getPathForFile(f))
        .filter((p) => typeof p === "string" && p.length > 0);
      if (paths.length > 0) {
        const added = await window.__hcShelf.addFiles(paths);
        if (added > 0) showToast(t().toastAddedFiles(added));
        if (openOnDrop) setOpen(true);
      }
    });
  }
  bindDropTarget(drawer, false);
  bindDropTarget(pill, true);

  // Hotkey Ctrl+Shift+V
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "v") {
      e.preventDefault();
      setOpen(!state.open);
    } else if (e.key === "Escape" && state.open) {
      setOpen(false);
    }
  });

  // Sync language with HyperConnect
  async function syncLanguage() {
    try {
      const lang = await window.electron?.i18n?.getCurrentLanguage?.();
      if (lang && I18N[lang]) {
        state.lang = lang;
        render();
      }
    } catch {}
  }

  window.electron?.i18n?.onLanguageChanged?.((lang) => {
    if (lang && I18N[lang]) {
      state.lang = lang;
      render();
    }
  });

  window.__hcShelf.onUpdate((data) => {
    state.autoCapture = data.autoCapture;
    state.items = data.items || [];
    render();
  });

  window.__hcShelf.onOpenShelf(() => {
    setOpen(true);
  });

  syncLanguage();
  refreshData();
})();
