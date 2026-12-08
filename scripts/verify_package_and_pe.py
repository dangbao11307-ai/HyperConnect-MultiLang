import hashlib
import json
import os
import struct

_BASE_EXE = r"C:\Program Files\MI\HyperConnect\2.0.5.610\hyperConnect.exe"
ORIG_EXE = _BASE_EXE + ".bak" if os.path.exists(_BASE_EXE + ".bak") else _BASE_EXE
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD_DIR = os.path.join(PROJECT_DIR, "build")
ASAR_PATH = os.path.join(BUILD_DIR, "app.asar")
META_PATH = os.path.join(BUILD_DIR, "build_meta.json")

with open(META_PATH, "r", encoding="utf-8") as mf:
    meta = json.load(mf)

# 1. Full block-by-block SHA256 verification of all 8,021 files in build/app.asar
with open(ASAR_PATH, "rb") as af:
    p0, p1, p2, str_len = struct.unpack("<IIII", af.read(16))
    raw_header = af.read(str_len)
    actual_header_hash = hashlib.sha256(raw_header).hexdigest()
    assert actual_header_hash == meta["new_header_sha256"], "Header hash mismatch!"
    tree = json.loads(raw_header.decode("utf-8"))
    base_offset = 8 + p1

    verified_count = 0
    def verify_node(node, prefix=""):
        global verified_count
        if "files" in node:
            for k, v in node["files"].items():
                verify_node(v, f"{prefix}/{k}" if prefix else k)
        else:
            if node.get("unpacked"):
                return
            off = int(node["offset"])
            sz = int(node["size"])
            af.seek(base_offset + off)
            data = af.read(sz)
            assert len(data) == sz, f"Size mismatch on {prefix}"
            h = hashlib.sha256(data).hexdigest()
            assert h == node["integrity"]["hash"], f"Hash mismatch on {prefix}"
            bs = node["integrity"]["blockSize"]
            blocks = node["integrity"]["blocks"]
            if sz == 0:
                assert blocks == [h]
            else:
                calc_blocks = [hashlib.sha256(data[i:i+bs]).hexdigest() for i in range(0, sz, bs)]
                assert calc_blocks == blocks, f"Block hash mismatch on {prefix}"
            verified_count += 1

    verify_node(tree)

print(f"Verified 100% SHA256 integrity of {verified_count} packed files in build/app.asar!")

# 2. Inspect PE header of hyperConnect.exe
with open(ORIG_EXE, "rb") as ef:
    exe_data = bytearray(ef.read())

e_lfanew = struct.unpack_from("<I", exe_data, 0x3C)[0]
pe_sig = exe_data[e_lfanew : e_lfanew + 4]
assert pe_sig == b"PE\x00\x00", "Invalid PE signature"
opt_offset = e_lfanew + 24
magic = struct.unpack_from("<H", exe_data, opt_offset)[0]
print(f"PE OptionalHeader Magic: 0x{magic:04X} ({'PE32+' if magic == 0x20B else 'PE32'})")
checksum_offset = opt_offset + 64
dll_char_offset = opt_offset + 70
pe_checksum = struct.unpack_from("<I", exe_data, checksum_offset)[0]
dll_chars = struct.unpack_from("<H", exe_data, dll_char_offset)[0]
force_integrity = bool(dll_chars & 0x0080)
print(f"PE CheckSum: 0x{pe_checksum:08X}, DllCharacteristics: 0x{dll_chars:04X}, FORCE_INTEGRITY(0x0080): {force_integrity}")

# Security directory entry (index 4 in DataDirectory; in PE32+ DataDirectory starts at opt_offset + 112)
sec_dir_offset = opt_offset + (112 if magic == 0x20B else 96) + 4 * 8
sec_va, sec_size = struct.unpack_from("<II", exe_data, sec_dir_offset)
print(f"Security Directory (Authenticode): offset={sec_va}, size={sec_size}, total_exe_len={len(exe_data)}")

# 3. Replace the 64-byte ASAR header hash in exe_data
old_h = meta["orig_header_sha256"].encode("ascii")
new_h = meta["new_header_sha256"].encode("ascii")
assert len(old_h) == 64 and len(new_h) == 64
pos = exe_data.find(old_h)
assert pos == meta["exe_hash_offset"]
exe_data[pos : pos + 64] = new_h

# Note: If an Authenticode table exists at the end of a modified PE, stripping the stale Authenticode signature
# (zeroing Security Directory VA/Size and truncating trailing cert table if at EOF, plus zeroing OptionalHeader CheckSum)
# prevents Windows SmartScreen / WinVerifyTrust "corrupted signature" errors!
if sec_va > 0 and sec_va + sec_size == len(exe_data) and not force_integrity:
    print("Stripping invalidated trailing Authenticode table and resetting PE CheckSum to 0 for clean unsigned PE...")
    del exe_data[sec_va:]
    struct.pack_into("<II", exe_data, sec_dir_offset, 0, 0)
    struct.pack_into("<I", exe_data, checksum_offset, 0)

out_exe = os.path.join(BUILD_DIR, "hyperConnect.exe")
with open(out_exe, "wb") as oef:
    oef.write(exe_data)

print(f"Wrote build/hyperConnect.exe ({len(exe_data):,} bytes)")
