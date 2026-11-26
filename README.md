# ☢️ Fallout 2 Web Client

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Play the classic post-apocalyptic RPG **Fallout 2** directly inside your web browser. This is an unofficial web port powered by Emscripten and WebAssembly (`fallout2-ce`), fully optimized for static web hosting.

---

## 🚀 How to Play

To play the game, you need to supply your own original Fallout 2 game assets. This client does **not** host, package, or distribute any copyrighted files.

1. Open the live web application: **[fallout2-web.vercel.app](https://fallout2-web.vercel.app/)**
2. Drag and drop the following files from your local Fallout 2 installation directory (GOG, Steam, or original CD):
   * **`MASTER.DAT`**
   * **`CRITTER.DAT`**
3. Wait a few seconds for the client to save these files into your browser's **IndexedDB** local storage. *(This is a one-time process; assets are persisted locally).*
4. Click **Initialize Game Runtime** to boot the game.
5. Press **F11** or click the fullscreen toggle to play in fullscreen.

---

## ⚡ Key Features

* **Access Passcode Gate:** Prompts for a PBKDF2-SHA256 verified passcode in a mobile-friendly Vault-Tec terminal modal before initializing the game runtime (enforces HTTPS in production with an automatic carve-out for `localhost` / loopback addresses).
* **iPhone & Android Touch Support:** Trackpad-style relative touch steering (1-finger drag to move cursor, 1-finger tap to left-click, 1-finger long-press to hold left-click for Fallout 2's context menu, 2-finger tap to right-click) paired with a collapsible minimalist on-screen control bar, expandable keybind drawer, and native soft keyboard input (`ABC`).
* **Chunked `.DAT` Bundling (Cloudflare Pages Ready):** Includes `scripts/split_dat.py` to split `MASTER.DAT` and `CRITTER.DAT` into 20 MiB chunks (under Cloudflare Pages' 25 MiB per-file limit) that auto-download and cache into IndexedDB on first load, with automatic fallback to manual file upload when unbundled.
* **PWA & 100% Offline Support:** The web app installs a service worker and acts as a Progressive Web App (PWA). You can install it on your device and play completely offline without an internet connection!
* **Persistent Offline Storage:** Uses browser IndexedDB to save your game files locally. Save games and config files are also automatically persisted.
* **WebGL Rendering:** Pixel-perfect rendering with aspect-ratio scaling to preserve the retro CRT presentation.
* **Input Interceptor:** Captures key controls and blocks default browser events (like backspace, tab, or context menu) from interrupting your gameplay.
* **Reset Storage Button:** Clear saved databanks in one click to re-upload files or change GOG/Steam assets.

---

## 📱 Mobile Controls (iPhone & Android)

On touch devices, gameplay automatically enables trackpad-style relative cursor control and a collapsible bottom control bar:

| Gesture / Control | Action |
| :--- | :--- |
| **1-finger drag** | Move cursor smoothly (trackpad-style) |
| **1-finger tap** | Left-click |
| **1-finger long-press & drag** | Left-click hold (Fallout 2 action/context menu) |
| **2-finger tap** | Right-click (toggle cursor mode / cancel) |
| **L-CLK / R-CLK** | Press-and-hold mouse buttons |
| **Primary Bar** | Quick keys (`INV`, `PIP`, `CHAR`, `SKILL`, `MAP`, `TURN`, `DONE`, `ESC`) |
| **KEYS** | Expandable drawer with all mode, skill (`1`-`8`), and system (`F1`-`F10`, `Ctrl+P`, `-`/`+`) shortcuts |
| **ABC** | Opens the native iOS/Android keyboard for typing names and saves |
| **HIDE / PAD** | Collapse or restore the on-screen bar |

---

## 📦 Bundling `.DAT` Files for Cloudflare Pages

Cloudflare Pages enforces a 25 MiB per-file limit. To self-host bundled archives for mobile players:

1. Place your original `MASTER.DAT` and `CRITTER.DAT` inside the `DAT/` directory.
2. Run the chunk splitter script:
   ```bash
   python scripts/split_dat.py
   ```
   This generates 20 MiB `.part###` files and `DAT/chunks/manifest.json`.
3. Remove or move the unsplit `DAT/MASTER.DAT` and `DAT/CRITTER.DAT` outside your publish directory before deploying (so only `DAT/chunks/` is uploaded).
4. Deploy with Cloudflare Pages (the included `_headers` file configures `COOP`/`COEP`, WASM MIME types, and immutable chunk caching).

On first visit, the client automatically detects `DAT/chunks/manifest.json`, downloads and reassembles the chunks with progress feedback, and caches them in IndexedDB for instant offline startup on subsequent visits.

---

## 🛠️ Self-Hosting & Running Locally

If you want to run this client locally on your own machine:

### 1. Clone the repository
```bash
git clone https://github.com/ayushthepiro11-design/Fallout2-Web.git
cd Fallout2-Web
```

### 2. Run a local server
Because of browser CORS and WebAssembly security restrictions, you cannot launch this by double-clicking `index.html`. You must run it through a local web server.

* **Using Python:**
  ```bash
  python -m http.server 8081
  ```
* **Using Node.js:**
  ```bash
  npx serve .
  ```

Open your browser and navigate to `http://localhost:8081`.

---


## 🎖️ Credits & Acknowledgments

This web client is built on top of incredible open-source projects:

* **[fallout2-ce](https://github.com/alexbatalov/fallout2-ce)** - The modern C++ community engine rewrite of Fallout 2 by Alex Batalov.
* **[Emscripten Compiler](https://emscripten.org/)** - The toolchain that compiled the engine source code into WebAssembly and JavaScript.
* **[Simple DirectMedia Layer (SDL2)](https://www.libsdl.org/)** - Low-level hardware access layer used for rendering, input routing, and audio.
* **IndexedDB API & HTML5 WebGL** - Browser technologies used to persistent-cache assets locally and render the game canvas.

---

## ⚖️ Legal Disclaimer

* This is an unofficial community project.
* Fallout 2 is a registered trademark of Bethesda Softworks / ZeniMax Media.
* No game files, audio, graphics, or proprietary assets are stored in this repository. All assets remain the copyright of their respective owners.
