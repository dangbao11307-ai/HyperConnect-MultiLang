import hashlib
import json
import os
import struct
import subprocess

_BASE_ASAR = r"C:\Program Files\MI\HyperConnect\2.0.5.610\resources\app.asar"
_BASE_EXE = r"C:\Program Files\MI\HyperConnect\2.0.5.610\hyperConnect.exe"
ORIG_ASAR = _BASE_ASAR + ".bak" if os.path.exists(_BASE_ASAR + ".bak") else _BASE_ASAR
ORIG_EXE = _BASE_EXE + ".bak" if os.path.exists(_BASE_EXE + ".bak") else _BASE_EXE
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(PROJECT_DIR, "src")
BUILD_DIR = os.path.join(PROJECT_DIR, "build")
DICT_DIR = os.path.join(PROJECT_DIR, "dictionaries")

os.makedirs(BUILD_DIR, exist_ok=True)
os.makedirs(DICT_DIR, exist_ok=True)

# 1. Load merged Vietnamese dictionaries
with open(os.path.join(DICT_DIR, "renderer_vi.json"), "r", encoding="utf-8") as f:
    vi_dict = json.load(f)
with open(os.path.join(DICT_DIR, "main_vi.json"), "r", encoding="utf-8") as f:
    sde_vi_dict = json.load(f)
with open(os.path.join(DICT_DIR, "quick_actions_vi.json"), "r", encoding="utf-8") as f:
    yin_vi_dict = json.load(f)

# 2. Read original ASAR header
with open(ORIG_ASAR, "rb") as f:
    h16 = f.read(16)
    p0, p1, p2, orig_str_len = struct.unpack("<IIII", h16)
    orig_raw_header = f.read(orig_str_len)
    orig_header_sha256 = hashlib.sha256(orig_raw_header).hexdigest()
    tree = json.loads(orig_raw_header.decode("utf-8"))
    orig_base_offset = 8 + p1

print("Original ASAR header SHA256:", orig_header_sha256)

# Verify original hash exists in hyperConnect.exe exactly once
with open(ORIG_EXE, "rb") as ef:
    exe_bytes = ef.read()
orig_hash_ascii = orig_header_sha256.encode("ascii")
exe_hash_count = exe_bytes.count(orig_hash_ascii)
exe_hash_offset = exe_bytes.find(orig_hash_ascii)
print(f"Original hash in hyperConnect.exe: count={exe_hash_count}, offset={exe_hash_offset}")
assert exe_hash_count == 1, f"Expected hash once in exe, found {exe_hash_count}"

def read_orig_file(rel_path):
    parts = rel_path.split("/")
    cur = tree
    for p in parts:
        cur = cur["files"][p]
    offset = int(cur["offset"])
    size = int(cur["size"])
    with open(ORIG_ASAR, "rb") as f:
        f.seek(orig_base_offset + offset)
        return f.read(size)

def replace_exact(text, target, replacement, expected_count=1, label=""):
    cnt = text.count(target)
    if cnt != expected_count:
        raise RuntimeError(f"[{label}] Expected {expected_count} occurrences, found {cnt} for:\n{target[:200]}")
    return text.replace(target, replacement)

# 3. Patch dist/index.html
index_html = read_orig_file("dist/index.html").decode("utf-8")
index_html = replace_exact(
    index_html,
    "<title>小米互联服务</title>",
    "<title>Xiaomi Interconnectivity</title>",
    1,
    "index.html title"
)
index_html = replace_exact(
    index_html,
    "</body>",
    '  <script defer src="./assets/hc-shelf.js"></script>\n  </body>',
    1,
    "index.html hc-shelf script"
)

# 4. Patch dist/assets/index-CtsFMlxf.js
idx_js = read_orig_file("dist/assets/index-CtsFMlxf.js").decode("utf-8")
vi_js_literal = json.dumps(vi_dict, ensure_ascii=False, separators=(",", ":"))
yin_vi_literal = json.dumps(yin_vi_dict, ensure_ascii=False, separators=(",", ":"))

idx_js = replace_exact(
    idx_js,
    "Zk={zh:Bat,en:Uat}",
    f"Vat_vi={vi_js_literal},Zk={{zh:Bat,en:Uat,vi:Vat_vi}}",
    1,
    "idx_js Zk"
)

idx_js = replace_exact(
    idx_js,
    "YIn={zh:ZIn,en:KIn}",
    f"VIn_vi={yin_vi_literal},YIn={{zh:ZIn,en:KIn,vi:VIn_vi}}",
    1,
    "idx_js YIn"
)

idx_js = replace_exact(
    idx_js,
    'async shouldForceChineseLanguage(){var t;if(((t=J4())==null?void 0:t.platform.os)==="win32")return!0;try{const n=await A2();return n.flavor==="xiaomi-notebook"||n.isXiaomiNotebook}catch(n){return console.warn("Failed to resolve product flavor for language policy:",n),!1}}',
    'async shouldForceChineseLanguage(){return!1}',
    1,
    "idx_js shouldForceChineseLanguage"
)

idx_js = replace_exact(
    idx_js,
    'return i==="zh"||i==="en"?i:null',
    'return i==="zh"||i==="en"||i==="vi"?i:null',
    1,
    "idx_js getHostLanguage"
)

idx_js = replace_exact(
    idx_js,
    'i=Zk[this.currentLanguage==="zh"?"en":"zh"][t]??t',
    'i=Zk.en[t]??Zk.zh[t]??t',
    1,
    "idx_js fallback"
)

idx_js = replace_exact(
    idx_js,
    'zRe=()=>iK==="zh"?"zh-CN":iK==="en"?"en-US":rGt',
    'zRe=()=>iK==="zh"?"zh-CN":iK==="vi"?"vi-VN":iK==="en"?"en-US":rGt',
    1,
    "idx_js MiCloud locale"
)

idx_js = replace_exact(
    idx_js,
    'E.getLanguage()==="zh"?"zh-CN":"en-US"',
    '(E.getLanguage()==="zh"?"zh-CN":E.getLanguage()==="vi"?"vi-VN":"en-US")',
    2,
    "idx_js DateTimeFormat"
)

idx_js = replace_exact(
    idx_js,
    'languageOptions:[{value:"system",label:gr("system")},{value:"zh",label:gr("settingsSimplifiedChinese")},{value:"en",label:gr("english")}]',
    'languageOptions:[{value:"system",label:gr("system")},{value:"vi",label:"Tiếng Việt"},{value:"en",label:gr("english")},{value:"zh",label:gr("settingsSimplifiedChinese")}]',
    1,
    "idx_js languageOptions"
)

idx_js = replace_exact(
    idx_js,
    'd.useEffect(()=>{var Kr,ta;if(!g)return;let jt=!1;return(ta=(Kr=nt().i18n)==null?void 0:Kr.getLanguagePreference)',
    'd.useEffect(()=>{var Kr,ta;let jt=!1;return(ta=(Kr=nt().i18n)==null?void 0:Kr.getLanguagePreference)',
    1,
    "idx_js getLanguagePreference on Windows"
)

idx_js = replace_exact(
    idx_js,
    't?c.jsx(oi,{title:T("settingsDisplayLanguage"),action:c.jsx(Uke,{value:o,label:T("settingsDisplayLanguage"),onChange:b,options:l})}):null',
    'c.jsx(oi,{title:T("settingsDisplayLanguage"),action:c.jsx(Uke,{value:o,label:T("settingsDisplayLanguage"),onChange:b,options:l})})',
    1,
    "idx_js yct branch 1"
)

idx_js = replace_exact(
    idx_js,
    'c.jsxs(Zs,{title:T("generalMoreFeatures"),children:[c.jsx(oi,{title:T("autoLaunch"),description:T("autoLaunchDescription"),action:c.jsx(Q0,{checked:r,label:T("autoLaunch"),onChange:v})}),',
    'c.jsxs(Zs,{title:T("generalMoreFeatures"),children:[c.jsx(oi,{title:T("settingsDisplayLanguage"),action:c.jsx(Uke,{value:o,label:T("settingsDisplayLanguage"),onChange:b,options:l})}),c.jsx(oi,{title:T("autoLaunch"),description:T("autoLaunchDescription"),action:c.jsx(Q0,{checked:r,label:T("autoLaunch"),onChange:v})}),',
    1,
    "idx_js yct branch 2"
)

# 5. Patch dist-electron/preload.cjs
preload_js = read_orig_file("dist-electron/preload.cjs").decode("utf-8")
preload_js = replace_exact(
    preload_js,
    'setLanguagePreference:e=>e!=="system"&&e!=="zh"&&e!=="en"?Promise.reject(new TypeError("Invalid UI language preference")):n.ipcRenderer.invoke(S.I18N_SET_LANGUAGE_PREFERENCE,e)',
    'setLanguagePreference:e=>e!=="system"&&e!=="zh"&&e!=="en"&&e!=="vi"?Promise.reject(new TypeError("Invalid UI language preference")):n.ipcRenderer.invoke(S.I18N_SET_LANGUAGE_PREFERENCE,e)',
    1,
    "preload setLanguagePreference"
)
preload_js = replace_exact(
    preload_js,
    'notifyLanguageChanged:e=>{e!=="zh"&&e!=="en"||n.ipcRenderer.send(S.I18N_LANGUAGE_CHANGED,e)}',
    'notifyLanguageChanged:e=>{e!=="zh"&&e!=="en"&&e!=="vi"||n.ipcRenderer.send(S.I18N_LANGUAGE_CHANGED,e)}',
    1,
    "preload notifyLanguageChanged"
)
preload_js = replace_exact(
    preload_js,
    'onLanguageChanged:e=>{let r=(o,i)=>{i!=="zh"&&i!=="en"||e(i)};',
    'onLanguageChanged:e=>{let r=(o,i)=>{i!=="zh"&&i!=="en"&&i!=="vi"||e(i)};',
    1,
    "preload onLanguageChanged"
)
preload_js += """
;(()=>{const __preElectron=require("electron");__preElectron.contextBridge.exposeInMainWorld("__hcShelf",{getData:()=>__preElectron.ipcRenderer.invoke("hc-shelf:getData"),toggleAutoCapture:e=>__preElectron.ipcRenderer.invoke("hc-shelf:toggleAutoCapture",e),addFiles:p=>__preElectron.ipcRenderer.invoke("hc-shelf:addFiles",p),pickFiles:()=>__preElectron.ipcRenderer.invoke("hc-shelf:pickFiles"),addFromClipboard:()=>__preElectron.ipcRenderer.invoke("hc-shelf:addFromClipboard"),copyItem:id=>__preElectron.ipcRenderer.invoke("hc-shelf:copyItem",id),openItem:id=>__preElectron.ipcRenderer.invoke("hc-shelf:openItem",id),revealItem:id=>__preElectron.ipcRenderer.invoke("hc-shelf:revealItem",id),saveImage:id=>__preElectron.ipcRenderer.invoke("hc-shelf:saveImage",id),togglePin:id=>__preElectron.ipcRenderer.invoke("hc-shelf:togglePin",id),deleteItem:id=>__preElectron.ipcRenderer.invoke("hc-shelf:deleteItem",id),clearUnpinned:()=>__preElectron.ipcRenderer.invoke("hc-shelf:clearUnpinned"),startDrag:id=>__preElectron.ipcRenderer.send("hc-shelf:startDrag",id),getPathForFile:f=>__preElectron.webUtils.getPathForFile(f),onUpdate:cb=>{const h=(_e,d)=>cb(d);__preElectron.ipcRenderer.on("hc-shelf:updated",h);return()=>__preElectron.ipcRenderer.removeListener("hc-shelf:updated",h)},onOpenShelf:cb=>{const h=()=>cb();__preElectron.ipcRenderer.on("hc-shelf:open",h);return()=>__preElectron.ipcRenderer.removeListener("hc-shelf:open",h)}});})();
"""

# 6. Patch dist-electron/main.js
main_js = read_orig_file("dist-electron/main.js").decode("utf-8")
sde_vi_literal = json.dumps(sde_vi_dict, ensure_ascii=False, separators=(",", ":"))

main_js = replace_exact(
    main_js,
    'function Omr(e){return(e?.trim().toLowerCase()??"").startsWith("zh")?"zh":"en"}',
    'function Omr(e){let l=e?.trim().toLowerCase()??"";return l.startsWith("zh")?"zh":l.startsWith("vi")?"vi":"en"}',
    1,
    "main Omr"
)

main_js = replace_exact(
    main_js,
    'function cPe(e){let t=e?.trim().replaceAll("_","-")??"";if(!t)return"en";try{let r=new Intl.Locale(t);return mPe.has(r.baseName)?"zh":"en"}catch{return"en"}}',
    'function cPe(e){let t=e?.trim().replaceAll("_","-")??"";if(!t)return"vi";if(t.toLowerCase().startsWith("vi"))return"vi";try{let r=new Intl.Locale(t);return mPe.has(r.baseName)?"zh":r.language==="vi"?"vi":"en"}catch{return"en"}}',
    1,
    "main cPe"
)

main_js = replace_exact(
    main_js,
    'function dPe(e,t,r){return e==="win32"||t==="xiaomi-notebook"?"zh":r}',
    'function dPe(e,t,r){return r}',
    1,
    "main dPe"
)

main_js = replace_exact(
    main_js,
    'function jte(e,t,r){return e!=="darwin"||t==="xiaomi-notebook"?"zh":r==="zh"||r==="en"||r==="system"?r:"system"}',
    'function jte(e,t,r){return r==="zh"||r==="en"||r==="vi"||r==="system"?r:"vi"}',
    1,
    "main jte"
)

main_js = replace_exact(
    main_js,
    'function Eh(e="generic",t="zh"){return e==="xiaomi-notebook"?Wg.systemAppName(e):t==="en"?"Xiaomi Interconnectivity":Wg.systemAppName(e)}',
    'function Eh(e="generic",t="zh"){return t==="vi"?(e==="xiaomi-notebook"?"Xiaomi Hyper XiaoAi":"Kết nối Xiaomi"):t==="en"?(e==="xiaomi-notebook"?"Xiaomi Hyper XiaoAi":"Xiaomi Interconnectivity"):Wg.systemAppName(e)}',
    1,
    "main Eh"
)

main_js = replace_exact(
    main_js,
    'function Tjt(e="zh"){return e==="en"?"Xiaomi Hyper XiaoAi":Mjt}',
    'function Tjt(e="zh"){return e==="en"||e==="vi"?"Xiaomi Hyper XiaoAi":Mjt}',
    1,
    "main Tjt"
)

main_js = replace_exact(
    main_js,
    'bi.on(qg.I18N_LANGUAGE_CHANGED,(D,b)=>{if(b==="zh"||b==="en"){',
    'bi.on(qg.I18N_LANGUAGE_CHANGED,(D,b)=>{if(b==="zh"||b==="en"||b==="vi"){',
    1,
    "main I18N_LANGUAGE_CHANGED"
)

main_js = replace_exact(
    main_js,
    'z3e={system:0,"zh-Hans":1,en:2}',
    'z3e={system:0,"zh-Hans":1,en:2,vi:2}',
    1,
    "main z3e"
)

main_js = replace_exact(
    main_js,
    'return JSON.parse(t.value).language==="en"?"en":"zh"',
    'return((_l)=>_l==="en"||_l==="vi"?_l:"zh")(JSON.parse(t.value).language)',
    1,
    "main db language"
)

tray_vi = (
    'Rrr(e)==="vi"?{'
    'newChat:"Trò chuyện mới",'
    'shelf:"Khay lưu trữ (Sao chép & File)",'
    'settings:"Cài đặt",'
    'quit:"Thoát",'
    'sendFile:"Gửi tệp",'
    'hotspot:"Bật Điểm phát sóng",'
    'disconnectHotspot:"Ngắt Điểm phát sóng (Đang bật)",'
    'hotspotConnecting:"Đang kết nối\\u2026",'
    'hotspotStopping:"Đang tắt\\u2026",'
    'hotspotEnabled:"Đang bật",'
    'hotspotBusy:"\\u25EF",'
    'sharedDesktop:"Màn hình chia sẻ",'
    'screenExtension:"Mở rộng màn hình",'
    'formatActionFailed:t=>`${t} thất bại. Vui lòng thử lại sau.`,'
    'superXiaoAi:"Xiaomi Hyper XiaoAi",'
    'showMainWindow:"Hiện cửa sổ chính"'
    '}:Rrr(e)==="en"?{'
    'shelf:"Clipboard & File Shelf",'
)
main_js = replace_exact(
    main_js,
    'function O2e(e){return Rrr(e)==="en"?{',
    'function O2e(e){return ' + tray_vi,
    1,
    "main O2e tray"
)
main_js = replace_exact(
    main_js,
    'showMainWindow:"Show Main Window"}:{',
    'showMainWindow:"Show Main Window"}:{shelf:"剪贴板与文件中转站",',
    1,
    "main O2e zh shelf"
)
main_js = replace_exact(
    main_js,
    'u.push({type:"separator"},{label:kp(s.settings),click:()=>{let c=wv(e());c&&c.webContents.send("app:openSettings")}}',
    'u.push({type:"separator"},{label:kp(s.shelf||"Khay lưu trữ"),click:()=>{let c=wv(e());c&&c.webContents.send("hc-shelf:open")}},{label:kp(s.settings),click:()=>{let c=wv(e());c&&c.webContents.send("app:openSettings")}}',
    1,
    "main fdn tray shelf item"
)

main_js = replace_exact(
    main_js,
    '}},Szt=class{currentLanguage="zh";onLanguageChange;setLanguage(e){this.currentLanguage=e,this.onLanguageChange?.(e)}getLanguage(){return this.currentLanguage}t(e,t){let r=sDe[this.currentLanguage][e];if(r===void 0){console.warn(`[mainI18n] Missing translation: ${e} (lang=${this.currentLanguage})`);let i=this.currentLanguage==="zh"?"en":"zh";r=sDe[i][e]??e}',
    f'}},vi:{sde_vi_literal}}},Szt=class{{currentLanguage="vi";onLanguageChange;setLanguage(e){{this.currentLanguage=e,this.onLanguageChange?.(e)}}getLanguage(){{return this.currentLanguage}}t(e,t){{let r=sDe[this.currentLanguage]?.[e];if(r===void 0){{console.warn(`[mainI18n] Missing translation: ${{e}} (lang=${{this.currentLanguage}})`);r=sDe.en[e]??sDe.zh[e]??e}}',
    1,
    "main sDe and Szt"
)

with open(os.path.join(SRC_DIR, "hc_shelf_main.js"), "r", encoding="utf-8") as sf:
    main_js += "\n" + sf.read()

with open(os.path.join(SRC_DIR, "hc-shelf.js"), "r", encoding="utf-8") as uf:
    hc_shelf_js = uf.read()

# 7. Run `node --check` on all 4 JS bundles!
tmp_check_dir = os.path.join(BUILD_DIR, "_syntax_check")
os.makedirs(tmp_check_dir, exist_ok=True)
for fn, content in [("index.mjs", idx_js), ("main.mjs", main_js), ("preload.cjs", preload_js), ("hc-shelf.js", hc_shelf_js)]:
    fp = os.path.join(tmp_check_dir, fn)
    with open(fp, "w", encoding="utf-8") as tf:
        tf.write(content)
    res = subprocess.run(["node", "--check", fp], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Syntax check FAILED for {fn}:\n{res.stderr}")
    print(f"Syntax check PASSED: {fn} ({len(content):,} chars)")

# 8. Repack app.asar streaming unchanged files and replacing/adding modified files
replacements = {
    "dist/index.html": index_html.encode("utf-8"),
    "dist/assets/index-CtsFMlxf.js": idx_js.encode("utf-8"),
    "dist-electron/preload.cjs": preload_js.encode("utf-8"),
    "dist-electron/main.js": main_js.encode("utf-8"),
}
hc_shelf_bytes = hc_shelf_js.encode("utf-8")

BLOCK_SIZE = 4194304

def compute_integrity(data_bytes):
    full_hash = hashlib.sha256(data_bytes).hexdigest()
    blocks = []
    if len(data_bytes) == 0:
        blocks.append(full_hash)
    else:
        for i in range(0, len(data_bytes), BLOCK_SIZE):
            blocks.append(hashlib.sha256(data_bytes[i : i + BLOCK_SIZE]).hexdigest())
    return {
        "algorithm": "SHA256",
        "hash": full_hash,
        "blockSize": BLOCK_SIZE,
        "blocks": blocks,
    }

# Stream payloads to temporary payload file first while updating new_tree offsets
payload_tmp = os.path.join(BUILD_DIR, "payload.tmp")
new_tree = json.loads(orig_raw_header.decode("utf-8"))

current_offset = 0

def process_node(node, prefix, orig_f, out_f):
    global current_offset
    if "files" in node:
        for name, child in node["files"].items():
            rel = f"{prefix}/{name}" if prefix else name
            process_node(child, rel, orig_f, out_f)
    else:
        if node.get("unpacked"):
            return
        if prefix in replacements:
            data = replacements[prefix]
            node["size"] = len(data)
            node["offset"] = str(current_offset)
            node["integrity"] = compute_integrity(data)
            out_f.write(data)
            current_offset += len(data)
            print(f"  Packed modified: {prefix} (new size={len(data):,})")
        else:
            orig_off = int(node["offset"])
            orig_sz = int(node["size"])
            orig_f.seek(orig_base_offset + orig_off)
            node["offset"] = str(current_offset)
            remaining = orig_sz
            while remaining > 0:
                chunk = orig_f.read(min(1048576, remaining))
                if not chunk:
                    raise RuntimeError(f"Unexpected EOF reading {prefix}")
                out_f.write(chunk)
                remaining -= len(chunk)
            current_offset += orig_sz

with open(ORIG_ASAR, "rb") as orig_f, open(payload_tmp, "wb") as out_f:
    process_node(new_tree, "", orig_f, out_f)
    # Add new file: dist/assets/hc-shelf.js
    new_tree["files"]["dist"]["files"]["assets"]["files"]["hc-shelf.js"] = {
        "size": len(hc_shelf_bytes),
        "offset": str(current_offset),
        "integrity": compute_integrity(hc_shelf_bytes),
    }
    out_f.write(hc_shelf_bytes)
    current_offset += len(hc_shelf_bytes)
    print(f"  Packed new file: dist/assets/hc-shelf.js (size={len(hc_shelf_bytes):,})")

new_raw_header = json.dumps(new_tree, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
new_str_len = len(new_raw_header)
aligned_str_len = ((new_str_len + 3) // 4) * 4
pad_len = aligned_str_len - new_str_len
new_p2 = 4 + aligned_str_len
new_p1 = 4 + new_p2
new_p0 = 4
new_header_sha256 = hashlib.sha256(new_raw_header).hexdigest()

out_asar = os.path.join(BUILD_DIR, "app.asar")
with open(out_asar, "wb") as af:
    af.write(struct.pack("<IIII", new_p0, new_p1, new_p2, new_str_len))
    af.write(new_raw_header)
    if pad_len:
        af.write(b"\x00" * pad_len)
    with open(payload_tmp, "rb") as pf:
        while True:
            buf = pf.read(4194304)
            if not buf:
                break
            af.write(buf)

os.remove(payload_tmp)

meta_info = {
    "version": "2.0.5.610",
    "orig_header_sha256": orig_header_sha256,
    "new_header_sha256": new_header_sha256,
    "exe_hash_offset": exe_hash_offset,
    "asar_size": os.path.getsize(out_asar),
}
with open(os.path.join(BUILD_DIR, "build_meta.json"), "w", encoding="utf-8") as mf:
    json.dump(meta_info, mf, indent=2)

print("\n=== BUILD SUCCESS ===")
print(json.dumps(meta_info, indent=2))
