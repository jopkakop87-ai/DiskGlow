import json
import os
import sys
import time
import uuid
import shutil
import hashlib
import threading

import psutil
import webview
from send2trash import send2trash

if getattr(sys, "frozen", False):
    WEB_DIR = os.path.join(sys._MEIPASS, "web")
else:
    WEB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")


def _app_dir():
    if getattr(sys, "frozen", False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))


SETTINGS_PATH = os.path.join(_app_dir(), "settings.json")


def normalize_path(path):
    if not path:
        return ""
    p = str(path).replace("/", "\\").strip()
    p = os.path.normpath(p)
    if len(p) == 2 and p[1] == ":":
        p += "\\"
    return p


class Api:
    def __init__(self):
        self._window = None
        self._is_maximized = False
        self._scans = {}
        self._scan_cache = {}

    # ---------- settings persistence ----------

    def load_settings(self):
        defaults = {
            "lang": "ru",
            "theme": "cyan",
            "permanent_delete": False,
            "show_hidden": True,
        }
        try:
            with open(SETTINGS_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                defaults.update({k: v for k, v in data.items() if k in defaults})
        except (OSError, ValueError):
            pass
        return defaults

    def save_settings(self, data):
        try:
            current = self.load_settings()
            if isinstance(data, dict):
                current.update({k: v for k, v in data.items() if k in current})
            with open(SETTINGS_PATH, "w", encoding="utf-8") as f:
                json.dump(current, f, ensure_ascii=False, indent=2)
            return {"ok": True}
        except OSError as exc:
            return {"ok": False, "error": str(exc)}

    # ---------- window controls ----------

    def minimize(self):
        if self._window:
            self._window.minimize()

    def toggle_maximize(self):
        if not self._window:
            return
        if self._is_maximized:
            self._window.restore()
            self._is_maximized = False
        else:
            self._window.maximize()
            self._is_maximized = True

    def close_window(self):
        if self._window:
            self._window.destroy()

    # ---------- disks ----------

    def get_disks(self):
        disks = []
        for part in psutil.disk_partitions(all=False):
            try:
                usage = psutil.disk_usage(part.mountpoint)
            except (PermissionError, OSError):
                continue
            disks.append({
                "mount": part.mountpoint,
                "device": part.device,
                "fstype": part.fstype,
                "total": usage.total,
                "used": usage.used,
                "free": usage.free,
                "percent": round(usage.percent, 1),
            })
        return disks

    # ---------- scanning ----------

    def start_scan(self, path, scan_id=None, show_hidden=True):
        if not scan_id:
            scan_id = uuid.uuid4().hex[:8]
        path = normalize_path(path)

        cached = self._scan_cache.get((path, bool(show_hidden)))
        if isinstance(cached, dict) and os.path.isdir(path):
            new_id = uuid.uuid4().hex[:8]
            state = dict(cached["state"])
            state["started"] = time.time()
            self._scans[new_id] = state
            return {"scan_id": new_id, "cached": True}

        state = {
            "status": "scanning",
            "progress": 0.0,
            "path": path,
            "entries": [],
            "error": None,
            "started": time.time(),
            "show_hidden": bool(show_hidden),
        }
        self._scans[scan_id] = state

        # instant first pass: names only, no sizes — files tab shows content right away
        try:
            with os.scandir(path) as it:
                items = list(it)
        except PermissionError:
            state["error"] = "Нет доступа к папке"
            state["status"] = "error"
            return {"scan_id": scan_id, "cached": False}
        except FileNotFoundError:
            state["error"] = "Папка не найдена"
            state["status"] = "error"
            return {"scan_id": scan_id, "cached": False}
        except OSError as exc:
            state["error"] = str(exc)
            state["status"] = "error"
            return {"scan_id": scan_id, "cached": False}

        if not show_hidden:
            items = [e for e in items if not self._is_hidden(e)]

        entries = []
        for entry in items[:500]:
            try:
                entries.append({
                    "name": entry.name,
                    "path": normalize_path(entry.path),
                    "is_dir": entry.is_dir(follow_symlinks=False),
                    "size": 0,
                    "modified": int(entry.stat(follow_symlinks=False).st_mtime) if not entry.is_dir(follow_symlinks=False) else 0,
                })
            except (PermissionError, OSError):
                continue

        entries.sort(key=lambda e: (not e["is_dir"],))
        state["entries"] = entries
        state["progress"] = 5.0

        thread = threading.Thread(target=self._scan_worker, args=(items, scan_id), daemon=True)
        thread.start()
        return {"scan_id": scan_id, "cached": False}

    def _scan_worker(self, items, scan_id):
        state = self._scans.get(scan_id)
        if not state:
            return
        path = state["path"]
        entries = list(state["entries"])
        by_name = {e["name"]: e for e in entries}
        total = max(len(items), 1)
        done = 0
        for i, entry in enumerate(items):
            if self._scans.get(scan_id) is None or state["status"] == "cancelled":
                return
            try:
                info = entry.stat(follow_symlinks=False)
                target = by_name.get(entry.name)
                size = info.st_size if not entry.is_dir(follow_symlinks=False) else 0
                if target is not None:
                    target["size"] = size
            except (PermissionError, OSError):
                pass
            done += 1
            state["progress"] = round(5.0 + done / total * 95.0, 1)

        entries.sort(key=lambda e: (not e["is_dir"], -e.get("size", 0)))
        state["entries"] = entries[:500]
        state["progress"] = 100.0
        if not state["error"]:
            state["status"] = "done"
            self._scan_cache[(path, state.get("show_hidden", True))] = {"state": dict(state)}

    @staticmethod
    def _is_hidden(entry):
        try:
            attrs = entry.stat(follow_symlinks=False).st_file_attributes
        except (OSError, AttributeError):
            return False
        if not isinstance(attrs, int):
            return False
        return bool(attrs & 0x6)  # FILE_ATTRIBUTE_HIDDEN | FILE_ATTRIBUTE_SYSTEM

    def get_scan_status(self, scan_id):
        state = self._scans.get(scan_id)
        if not state:
            return {"status": "unknown"}
        result = dict(state)
        result["path"] = normalize_path(result.get("path", ""))
        return result

    # ---------- duplicate scan ----------

    DUP_MIN_SIZE = 1024 * 1024  # only files >= 1 MB can be duplicates worth scanning
    _DUP_SKIP_DIRS = {
        "windows", "program files", "program files (x86)", "programdata",
        "$recycle.bin", "appdata", "system volume information",
        "bootmgr", "msocache", "$winRE.~bt", "recovery", "perflogs",
    }

    def start_duplicate_scan(self, disk_path):
        path = normalize_path(disk_path)
        if not os.path.isdir(path):
            return {"scan_id": None, "error": True}
        scan_id = uuid.uuid4().hex[:8]
        state = {
            "status": "scanning",
            "progress": 0.0,
            "phase": "walk",
            "groups": [],
            "reclaimable": 0,
            "error": None,
            "path": path,
        }
        self._scans[scan_id] = state
        threading.Thread(target=self._duplicate_worker, args=(path, scan_id), daemon=True).start()
        return {"scan_id": scan_id}

    def _walk_for_duplicates(self, root, on_file):
        stack = [root]
        while stack:
            current = stack.pop()
            try:
                with os.scandir(current) as it:
                    entries = list(it)
            except (PermissionError, OSError):
                continue
            for entry in entries:
                try:
                    if entry.is_dir(follow_symlinks=False):
                        if entry.name.lower() not in self._DUP_SKIP_DIRS:
                            stack.append(entry.path)
                    else:
                        on_file(entry)
                except (PermissionError, OSError):
                    continue

    def _duplicate_worker(self, path, scan_id):
        state = self._scans.get(scan_id)
        if not state:
            return
        try:
            # phase 1: group files >= 1 MB by exact size
            by_size = {}
            total_files = [0]

            def collect(entry):
                try:
                    size = entry.stat(follow_symlinks=False).st_size
                except (PermissionError, OSError):
                    return
                total_files[0] += 1
                if size >= self.DUP_MIN_SIZE:
                    by_size.setdefault(size, []).append(normalize_path(entry.path))

            self._walk_for_duplicates(path, collect)
            candidates = {s: paths for s, paths in by_size.items() if len(paths) > 1}
            cand_count = sum(len(p) for p in candidates.values())

            # phase 2: quick MD5 of first + last 64 KB chunks
            state["phase"] = "quick"
            by_quick = {}
            done = 0
            head_tail = 64 * 1024
            for size, paths in candidates.items():
                if self._scans.get(scan_id) is None or state["status"] == "cancelled":
                    return
                for fpath in paths:
                    qhash = _quick_hash(fpath, head_tail)
                    if qhash:
                        by_quick.setdefault((size, qhash), []).append(fpath)
                done += len(paths)
                state["progress"] = round(min(done / max(cand_count, 1) * 50.0, 50.0), 1)

            # phase 3: full MD5 only for quick-hash matches with >1 candidate
            state["phase"] = "full"
            groups = []
            done2 = 0
            final_candidates = [ps for ps in by_quick.values() if len(ps) > 1]
            total_final = max(sum(len(ps) for ps in final_candidates), 1)
            for paths in final_candidates:
                if self._scans.get(scan_id) is None or state["status"] == "cancelled":
                    return
                by_full = {}
                size = os.path.getsize(paths[0]) if paths else 0
                for fpath in paths:
                    h = _full_hash(fpath)
                    if h:
                        by_full.setdefault(h, []).append(fpath)
                    done2 += 1
                    state["progress"] = round(50.0 + done2 / total_final * 50.0, 1)
                for h, group_paths in by_full.items():
                    if len(group_paths) > 1:
                        groups.append({
                            "size": size,
                            "hash": h,
                            "paths": group_paths,
                            "reclaimable": size * (len(group_paths) - 1),
                        })

            groups.sort(key=lambda g: -g["reclaimable"])
            state["groups"] = groups
            state["reclaimable"] = sum(g["reclaimable"] for g in groups)
            state["progress"] = 100.0
            state["status"] = "done"
        except Exception as exc:
            state["error"] = str(exc)
            state["status"] = "error"

    def get_duplicate_status(self, scan_id):
        state = self._scans.get(scan_id)
        if not state or "groups" not in state:
            return {"status": "unknown"}
        result = dict(state)
        result["path"] = normalize_path(result.get("path", ""))
        return result

    # ---------- actions ----------

    def open_in_explorer(self, path):
        try:
            os.startfile(normalize_path(path))
            return True
        except OSError:
            return False

    def delete_item(self, path, permanent=False):
        try:
            if permanent:
                target = normalize_path(path)
                if os.path.isdir(target):
                    shutil.rmtree(target, ignore_errors=True)
                else:
                    os.remove(target)
            else:
                send2trash(normalize_path(path))
            self._scan_cache.clear()
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def clear_scan_cache(self):
        self._scan_cache.clear()
        return {"ok": True}

    # ---------- junk cleaning ----------

    def _junk_targets(self):
        targets = []
        temp = os.environ.get("TEMP") or r"C:\Users\%USERNAME%\AppData\Local\Temp"
        if os.path.isdir(temp):
            targets.append({"id": "user_temp", "name": "Временные файлы пользователя", "path": temp})
        wintemp = r"C:\Windows\Temp"
        if os.path.isdir(wintemp):
            targets.append({"id": "win_temp", "name": "Системный Temp (Windows)", "path": wintemp})
        updates = r"C:\Windows\SoftwareDistribution\Download"
        if os.path.isdir(updates):
            targets.append({"id": "updates", "name": "Кэш обновлений Windows", "path": updates})
        return targets

    def _dir_size(self, path):
        total = 0
        count = 0
        try:
            with os.scandir(path) as it:
                stack = list(it)
                while stack:
                    entry = stack.pop()
                    try:
                        if entry.is_dir(follow_symlinks=False):
                            with os.scandir(entry.path) as sub:
                                stack.extend(sub)
                        else:
                            total += entry.stat().st_size
                            count += 1
                    except (PermissionError, OSError):
                        continue
        except (PermissionError, OSError):
            pass
        return total, count

    def scan_junk(self):
        result = []
        for target in self._junk_targets():
            size, count = self._dir_size(target["path"])
            result.append({**target, "size": size, "count": count})
        return {"targets": result, "total": sum(t["size"] for t in result)}

    def clean_junk(self):
        freed = 0
        errors = []
        for target in self._junk_targets():
            path = target["path"]
            try:
                with os.scandir(path) as it:
                    entries = list(it)
            except (PermissionError, OSError):
                continue
            for entry in entries:
                size_before = 0
                if not entry.is_dir(follow_symlinks=False):
                    try:
                        size_before = entry.stat().st_size
                    except OSError:
                        pass
                try:
                    send2trash(entry.path)
                    freed += size_before
                except Exception:
                    shutil.rmtree(entry.path, ignore_errors=True)
        self._scan_cache.clear()
        return {"ok": True, "freed_bytes": freed}


def _quick_hash(path, chunk):
    try:
        h = hashlib.md5()
        size = os.path.getsize(path)
        with open(path, "rb") as f:
            h.update(f.read(chunk))
            if size > chunk * 2:
                f.seek(size - chunk)
                h.update(f.read(chunk))
        return h.hexdigest()
    except (PermissionError, OSError):
        return None


def _full_hash(path):
    try:
        h = hashlib.md5()
        with open(path, "rb") as f:
            while True:
                block = f.read(1024 * 1024)
                if not block:
                    break
                h.update(block)
        return h.hexdigest()
    except (PermissionError, OSError):
        return None


def main():
    api = Api()
    window = webview.create_window(
        "DiskGlow",
        url=os.path.join(WEB_DIR, "index.html"),
        js_api=api,
        width=1180,
        height=750,
        frameless=True,
        background_color="#090d16",
        min_size=(940, 620),
    )
    api._window = window

    def on_loaded():
        pass

    webview.start(debug=False)


if __name__ == "__main__":
    main()