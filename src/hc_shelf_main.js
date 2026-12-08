import * as __hcShelfFs from "node:fs";
import * as __hcShelfPath from "node:path";
import * as __hcShelfCrypto from "node:crypto";
import { createRequire as __hcShelfCreateRequire } from "node:module";

(() => {
  const __hcShelfElectron = __hcShelfCreateRequire(import.meta.url)("electron");
  const { app, ipcMain, clipboard, shell, dialog, nativeImage, BrowserWindow } = __hcShelfElectron;

  const SHELF_MAX_ITEMS = 80;
  const SHELF_POLL_MS = 1200;

  let shelfState = {
    autoCapture: true,
    items: []
  };
  let lastTextSig = "";
  let lastImgSig = "";
  let shelfFilePath = null;
  let dragIconCache = null;

  function getShelfFilePath() {
    if (!shelfFilePath) {
      shelfFilePath = __hcShelfPath.join(app.getPath("userData"), "hyperconnect-shelf.json");
    }
    return shelfFilePath;
  }

  function loadShelf() {
    try {
      const fp = getShelfFilePath();
      if (__hcShelfFs.existsSync(fp)) {
        const raw = JSON.parse(__hcShelfFs.readFileSync(fp, "utf8"));
        if (raw && Array.isArray(raw.items)) {
          shelfState.items = raw.items.slice(0, SHELF_MAX_ITEMS);
        }
        if (typeof raw?.autoCapture === "boolean") {
          shelfState.autoCapture = raw.autoCapture;
        }
      }
    } catch (err) {
      console.warn("[hc-shelf] Failed to load shelf:", err);
    }
  }

  function saveShelf() {
    try {
      const fp = getShelfFilePath();
      __hcShelfFs.mkdirSync(__hcShelfPath.dirname(fp), { recursive: true });
      __hcShelfFs.writeFileSync(fp, JSON.stringify(shelfState, null, 2), "utf8");
    } catch (err) {
      console.warn("[hc-shelf] Failed to save shelf:", err);
    }
  }

  function broadcastShelf() {
    const enriched = shelfState.items.map((item) =>
      item.kind === "file" ? { ...item, exists: __hcShelfFs.existsSync(item.path) } : item
    );
    const payload = { autoCapture: shelfState.autoCapture, items: enriched };
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed() && !win.webContents.isDestroyed()) {
        win.webContents.send("hc-shelf:updated", payload);
      }
    }
  }

  function trimUnpinned() {
    if (shelfState.items.length <= SHELF_MAX_ITEMS) return;
    const pinned = shelfState.items.filter((x) => x.pinned);
    const unpinned = shelfState.items.filter((x) => !x.pinned);
    const keepCount = Math.max(0, SHELF_MAX_ITEMS - pinned.length);
    shelfState.items = [...pinned, ...unpinned.slice(0, keepCount)]
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);
  }

  function upsertTextItem(text) {
    if (!text || !text.trim()) return false;
    const trimmed = text.slice(0, 50000);
    const now = Date.now();
    const existingIdx = shelfState.items.findIndex((x) => x.kind === "text" && x.text === trimmed);
    if (existingIdx !== -1) {
      const existing = shelfState.items[existingIdx];
      existing.updatedAt = now;
      shelfState.items.splice(existingIdx, 1);
      shelfState.items.unshift(existing);
    } else {
      shelfState.items.unshift({
        id: "txt_" + __hcShelfCrypto.randomUUID(),
        kind: "text",
        text: trimmed,
        isUrl: /^https?:\/\/\S+$/i.test(trimmed.trim()),
        pinned: false,
        createdAt: now,
        updatedAt: now
      });
    }
    shelfState.items.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);
    trimUnpinned();
    saveShelf();
    broadcastShelf();
    return true;
  }

  function upsertImageItem(img) {
    if (!img || img.isEmpty()) return false;
    const pngBuf = img.toPNG();
    if (!pngBuf || pngBuf.length === 0) return false;
    const hash = __hcShelfCrypto.createHash("sha256").update(pngBuf).digest("hex").slice(0, 16);
    const sz = img.getSize();
    const preview = sz.width > 420 ? img.resize({ width: 420 }).toDataURL() : img.toDataURL();
    const fullDataUrl = img.toDataURL();
    const now = Date.now();
    const existingIdx = shelfState.items.findIndex((x) => x.kind === "image" && x.hash === hash);
    if (existingIdx !== -1) {
      const existing = shelfState.items[existingIdx];
      existing.updatedAt = now;
      shelfState.items.splice(existingIdx, 1);
      shelfState.items.unshift(existing);
    } else {
      shelfState.items.unshift({
        id: "img_" + __hcShelfCrypto.randomUUID(),
        kind: "image",
        hash,
        width: sz.width,
        height: sz.height,
        preview,
        dataUrl: fullDataUrl,
        pinned: false,
        createdAt: now,
        updatedAt: now
      });
    }
    shelfState.items.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);
    trimUnpinned();
    saveShelf();
    broadcastShelf();
    return true;
  }

  function addFilePaths(paths) {
    if (!Array.isArray(paths) || paths.length === 0) return 0;
    const now = Date.now();
    let added = 0;
    for (const rawPath of paths) {
      if (typeof rawPath !== "string" || !rawPath.trim()) continue;
      const fp = rawPath.trim();
      try {
        const st = __hcShelfFs.statSync(fp);
        const name = __hcShelfPath.basename(fp);
        const isDir = st.isDirectory();
        const size = isDir ? 0 : st.size;
        const ext = isDir ? "folder" : (__hcShelfPath.extname(name).slice(1).toLowerCase() || "file");
        const existingIdx = shelfState.items.findIndex((x) => x.kind === "file" && x.path === fp);
        if (existingIdx !== -1) {
          const existing = shelfState.items[existingIdx];
          existing.updatedAt = now;
          existing.size = size;
          shelfState.items.splice(existingIdx, 1);
          shelfState.items.unshift(existing);
        } else {
          shelfState.items.unshift({
            id: "file_" + __hcShelfCrypto.randomUUID(),
            kind: "file",
            name,
            path: fp,
            size,
            ext,
            isDir,
            pinned: false,
            createdAt: now,
            updatedAt: now
          });
        }
        added++;
      } catch (e) {
        console.warn("[hc-shelf] stat failed:", fp, e);
      }
    }
    if (added > 0) {
      shelfState.items.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);
      trimUnpinned();
      saveShelf();
      broadcastShelf();
    }
    return added;
  }

  function pollClipboard() {
    if (!shelfState.autoCapture) return;
    try {
      const txt = clipboard.readText();
      if (txt && txt.trim()) {
        const sig = __hcShelfCrypto.createHash("sha1").update(txt).digest("hex");
        if (sig !== lastTextSig) {
          lastTextSig = sig;
          upsertTextItem(txt);
          return;
        }
      }
      const img = clipboard.readImage();
      if (img && !img.isEmpty()) {
        const buf = img.toPNG();
        const isig = __hcShelfCrypto.createHash("sha1").update(buf).digest("hex");
        if (isig !== lastImgSig) {
          lastImgSig = isig;
          upsertImageItem(img);
        }
      }
    } catch {}
  }

  function getDragIcon() {
    if (dragIconCache) return dragIconCache;
    const b64 = "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAIklEQVQ4T2NkYGD4z0ABYBw1gGE0DBhGw4BhWIQBAE4wAwH5n4V8AAAAAElFTkSuQmCC";
    dragIconCache = nativeImage.createFromDataURL("data:image/png;base64," + b64);
    return dragIconCache;
  }

  app.whenReady().then(() => {
    loadShelf();
    try {
      const t0 = clipboard.readText();
      if (t0) lastTextSig = __hcShelfCrypto.createHash("sha1").update(t0).digest("hex");
      const i0 = clipboard.readImage();
      if (i0 && !i0.isEmpty()) lastImgSig = __hcShelfCrypto.createHash("sha1").update(i0.toPNG()).digest("hex");
    } catch {}

    setInterval(pollClipboard, SHELF_POLL_MS);

    ipcMain.handle("hc-shelf:getData", () => {
      const enriched = shelfState.items.map((item) =>
        item.kind === "file" ? { ...item, exists: __hcShelfFs.existsSync(item.path) } : item
      );
      return { autoCapture: shelfState.autoCapture, items: enriched };
    });

    ipcMain.handle("hc-shelf:toggleAutoCapture", (_e, enabled) => {
      shelfState.autoCapture = Boolean(enabled);
      saveShelf();
      broadcastShelf();
      return shelfState.autoCapture;
    });

    ipcMain.handle("hc-shelf:addFiles", (_e, paths) => addFilePaths(paths));

    ipcMain.handle("hc-shelf:pickFiles", async (e) => {
      const win = BrowserWindow.fromWebContents(e.sender);
      const res = await dialog.showOpenDialog(win || undefined, {
        properties: ["openFile", "multiSelections"]
      });
      if (res.canceled || !res.filePaths?.length) return 0;
      return addFilePaths(res.filePaths);
    });

    ipcMain.handle("hc-shelf:addFromClipboard", () => {
      const txt = clipboard.readText();
      if (txt && txt.trim()) {
        lastTextSig = __hcShelfCrypto.createHash("sha1").update(txt).digest("hex");
        return upsertTextItem(txt);
      }
      const img = clipboard.readImage();
      if (img && !img.isEmpty()) {
        lastImgSig = __hcShelfCrypto.createHash("sha1").update(img.toPNG()).digest("hex");
        return upsertImageItem(img);
      }
      return false;
    });

    ipcMain.handle("hc-shelf:copyItem", (_e, id) => {
      const item = shelfState.items.find((x) => x.id === id);
      if (!item) return false;
      if (item.kind === "text") {
        lastTextSig = __hcShelfCrypto.createHash("sha1").update(item.text).digest("hex");
        clipboard.writeText(item.text);
        return true;
      }
      if (item.kind === "image") {
        const img = nativeImage.createFromDataURL(item.dataUrl || item.preview);
        lastImgSig = __hcShelfCrypto.createHash("sha1").update(img.toPNG()).digest("hex");
        clipboard.writeImage(img);
        return true;
      }
      if (item.kind === "file") {
        lastTextSig = __hcShelfCrypto.createHash("sha1").update(item.path).digest("hex");
        clipboard.writeText(item.path);
        return true;
      }
      return false;
    });

    ipcMain.handle("hc-shelf:openItem", async (_e, id) => {
      const item = shelfState.items.find((x) => x.id === id);
      if (!item) return false;
      if (item.kind === "text" && item.isUrl) {
        await shell.openExternal(item.text.trim());
        return true;
      }
      if (item.kind === "file") {
        await shell.openPath(item.path);
        return true;
      }
      return false;
    });

    ipcMain.handle("hc-shelf:revealItem", (_e, id) => {
      const item = shelfState.items.find((x) => x.id === id);
      if (!item || item.kind !== "file") return false;
      shell.showItemInFolder(item.path);
      return true;
    });

    ipcMain.handle("hc-shelf:saveImage", async (e, id) => {
      const item = shelfState.items.find((x) => x.id === id && x.kind === "image");
      if (!item) return false;
      const win = BrowserWindow.fromWebContents(e.sender);
      const res = await dialog.showSaveDialog(win || undefined, {
        defaultPath: `clipboard-${Date.now()}.png`,
        filters: [{ name: "PNG Image", extensions: ["png"] }]
      });
      if (res.canceled || !res.filePath) return false;
      const img = nativeImage.createFromDataURL(item.dataUrl || item.preview);
      __hcShelfFs.writeFileSync(res.filePath, img.toPNG());
      return true;
    });

    ipcMain.handle("hc-shelf:togglePin", (_e, id) => {
      const item = shelfState.items.find((x) => x.id === id);
      if (!item) return false;
      item.pinned = !item.pinned;
      shelfState.items.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updatedAt - a.updatedAt);
      saveShelf();
      broadcastShelf();
      return true;
    });

    ipcMain.handle("hc-shelf:deleteItem", (_e, id) => {
      shelfState.items = shelfState.items.filter((x) => x.id !== id);
      saveShelf();
      broadcastShelf();
      return true;
    });

    ipcMain.handle("hc-shelf:clearUnpinned", () => {
      shelfState.items = shelfState.items.filter((x) => x.pinned);
      saveShelf();
      broadcastShelf();
      return true;
    });

    ipcMain.on("hc-shelf:startDrag", async (event, id) => {
      const item = shelfState.items.find((x) => x.id === id && x.kind === "file");
      if (!item || !__hcShelfFs.existsSync(item.path)) return;
      let icon = getDragIcon();
      try {
        icon = await app.getFileIcon(item.path, { size: "normal" });
      } catch {}
      event.sender.startDrag({ file: item.path, icon });
    });
  });
})();
