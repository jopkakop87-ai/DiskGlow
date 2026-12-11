<div align="center">

# ✨ DiskGlow

**A visual disk analyzer, smart cleaner and duplicate finder for Windows**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Windows](https://img.shields.io/badge/Windows-10%2F11-0078D6?style=for-the-badge&logo=windows&logoColor=white)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

Built with **Python + pywebview + Tailwind CSS** — a native-feeling desktop app wrapped around a modern glassmorphism UI.

</div>

---

## 🚀 Features

DiskGlow packs five focused tabs into one lightweight window:

### ◔ Overview
See how full your drives are at a glance with an animated neon **donut chart** — used space, free space and cache breakdown per disk, rendered in real time.

### 🗂 Files
Browse any folder like Explorer but smarter: instant first-pass scan, **file cards with sizes**, breadcrumbs, quick-root shortcuts, hidden/system file support and live scan progress.

### ✦ Cleanup
Smart cleanup of temporary files and caches (temp folders, browser caches and other junk). Everything is moved to the **Recycle Bin by default** — nothing is ever lost permanently. Optional permanent-delete mode in Settings.

### ⧉ Duplicates
Find identical files across a whole disk using a fast three-stage pipeline: **size → quick hash → full MD5**. Review duplicate groups, see how much space you can reclaim, and delete extra copies safely.

### ⚙ Settings
- 🌐 Interface language — **Russian / English**
- 🎨 Theme Glow accent colors (Cyan, Purple, Emerald)
- 🗑 Delete behavior — Recycle Bin or permanent deletion
- 👁 Show/hide hidden & system files
- 🧹 One-click scan cache reset

---

## 📦 Download

Grab the latest ready-to-run **`DiskGlow.exe`** from the [Releases](../../releases) page — no Python installation required.

## 🛠 Run from Source

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/DiskGlow.git
cd DiskGlow

# 2. Install dependencies
pip install -r requirements.txt

# 3. Launch
python main.py
```

### Build a standalone `.exe` (optional)

```bash
pyinstaller DiskGlow.spec
```

The result (`dist/DiskGlow.exe`) is a single onefile build with the web UI and icon embedded.

---

## 🇷🇺 О проекте (Русский)

**DiskGlow** — визуальный анализатор дисков, умный очиститель и поисковик дубликатов для Windows на Python + pywebview + Tailwind CSS.

Пять вкладок: **Обзор** (наглядная диаграмма заполнения диска), **Файлы** (удобный просмотрщик с размерами), **Очистка** (безопасное удаление мусора в корзину), **Дубликаты** (поиск одинаковых файлов по размеру, быстрому хэшу и MD5) и **Настройки** (язык RU/EN, темы подсветки, режим удаления).

Скачайте готовый `DiskGlow.exe` из раздела [Releases](../../releases) или запустите из исходников:

```bash
pip install -r requirements.txt
python main.py
```

---

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.