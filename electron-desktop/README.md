# Browser Automation Tool — Desktop App

A Windows desktop automation tool built with **Electron.js**, **Node.js**, **React**, and **Playwright**.

## Features

- **URL Manager**: Add, edit, delete, import, export URLs
- **Multi-session automation**: Open multiple browser instances concurrently
- **Auto-scroll**: Top to bottom with configurable speed and random delays
- **Random mouse movement** and **internal link clicking**
- **Start / Stop / Pause / Resume** controls
- **Proxy support**: ip:port or user:pass@ip:port, with rotation
- **Live log console** with color-coded entries
- **Dashboard**: Active sessions, completed, total processed
- **Task Scheduler**: Run now or at a scheduled datetime
- **License system**: Key activation with optional API verification
- **Windows .exe installer** via Electron Builder

## Demo License Keys

- `DEMO-1234-5678-9012` — Starter tier (expires 2027)
- `PRO-ABCD-EFGH-IJKL` — Professional tier (expires 2027)
- `ENT-XXXX-YYYY-ZZZZ` — Enterprise tier (no expiry)

---

## Running Locally (Web Preview)

The app is also available as a web application via the Replit preview.

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)

### Start the Web App

```bash
# From the root workspace
pnpm install

# Start the API server (port 8080)
pnpm --filter @workspace/api-server run dev

# Start the React frontend (port 25370)
pnpm --filter @workspace/browser-automation run dev
```

Then open `http://localhost:25370` in your browser.

---

## Building the Electron Desktop App

### Prerequisites

1. **Node.js 18+** — https://nodejs.org
2. **Windows** (for building a .exe) or cross-compile from any platform
3. **Playwright Chromium** — installed automatically during setup

### Step 1: Install Dependencies

```bash
cd electron-desktop
npm install
```

### Step 2: Install Playwright Chromium

```bash
npx playwright install chromium
```

### Step 3: Build the React Frontend

The frontend requires `PORT` and `BASE_PATH` when building. From project root:

```bash
# From project root (ensures workspace deps are installed)
pnpm install

# Build the frontend (output: artifacts/browser-automation/dist/public/)
cd artifacts/browser-automation && PORT=5173 BASE_PATH=/ pnpm run build
# Or from electron-desktop: npm run build:frontend
```

### Step 4: Run the Electron App (no installer)

With the frontend already built:

```bash
cd electron-desktop
npm install
npx playwright install chromium
npm start
```

The app window loads the UI from the local Express server (port 3001), which serves both the built SPA and the API.

**Dev mode (no frontend build):** Run the React dev server, then Electron:

```bash
# Terminal 1 — from repo root
cd artifacts/browser-automation && PORT=25370 BASE_PATH=/ ELECTRON_DEV_API_PORT=3001 pnpm run dev

# Terminal 2
cd electron-desktop && npm run dev:live
```

### Step 5: Build the Windows Installer

```bash
cd electron-desktop
npm run dist:win
```

The installer will be in `electron-desktop/dist-electron/`. Building the frontend first is required (Step 3).

---

## Folder Structure

```
electron-desktop/
├── electron/
│   ├── main.js          # Electron main process
│   └── preload.js       # Secure IPC bridge
├── server/
│   └── index.js         # Standalone Express API server (bundled in app)
├── build/
│   └── icon.ico         # App icon (add your own)
├── package.json         # Electron + electron-builder config
└── README.md

artifacts/
├── browser-automation/  # React + Vite frontend
└── api-server/          # Express API server (for web/dev use)
```

---

## Configuration

### Custom License API Endpoint

To use your own license verification server, set the `LICENSE_API_URL` environment variable:

```
LICENSE_API_URL=https://your-license-server.com
```

Your server should respond to `POST /verify` with:
```json
{ "valid": true, "tier": "pro", "expiresAt": "2025-12-31T23:59:59Z" }
```
or:
```json
{ "valid": false, "message": "Invalid key" }
```

### Proxy Format

Supported proxy formats:
```
192.168.1.1:8080
username:password@192.168.1.1:8080
socks5://192.168.1.1:1080
```

### Using proxies from your provider (table view → input)

If your proxy provider shows a table with **IP**, **Port**, **Username**, and **Password**:

1. **Single proxy (Add box)**  
   Use one line in this form:
   ```text
   username:password@ip:port
   ```
   Example: `omqowhhq:52usr5qoch3o@31.59.20.176:6754`

2. **Multiple proxies (Batch)**  
   - Open the **“Paste proxies…”** text area.
   - Paste one proxy per line in the same form:
     ```text
     username:password@ip:port
     ```
   - Example (multiple lines):
     ```text
     omqowhhq:52usr5qoch3o@31.59.20.176:6754
     omqowhhq:52usr5qoch3o@23.95.150.145:6114
     omqowhhq:52usr5qoch3o@198.23.239.134:6540
     ```
   - Click **Batch** to import all.

3. **No username/password**  
   If the provider only gives IP and port, use:
   ```text
   ip:port
   ```
   Example: `31.59.20.176:6754`

4. **SOCKS5**  
   For SOCKS5, either:
   - Use the same `username:password@ip:port` and set the type dropdown to **SOCKS5**, or  
   - Prefix the line: `socks5://username:password@ip:port`

5. **Make traffic use proxies (view from proxy country)**  
   In **Command Deck** → **Parameters**, turn **Proxy Net** ON before starting the run. Optionally turn **Rotate Proxies** ON to use a different proxy per URL/session. Without these, the run will use your local IP.

---

## Settings Reference

| Setting | Description | Default |
|---|---|---|
| Concurrent Sessions | Max parallel browser instances | 3 |
| Delay Between URLs | ms to wait between launching sessions | 2000 |
| Min Random Wait | Minimum random pause during browsing | 1000 |
| Max Random Wait | Maximum random pause during browsing | 5000 |
| Scroll Speed | slow / medium / fast | medium |
| Headless Mode | Run browsers invisibly | true |
| Random Mouse Movement | Simulate human mouse movement | false |
| Click Internal Links | Click random same-domain links | false |
| Use Proxies | Route through proxy list | false |
| Rotate Proxies | Rotate proxy per session | false |

---

## Production deployment and build

Use this flow to build installers for distribution or to run in a production-like environment.

### 1. Prerequisites

- **Node.js 18+** (LTS recommended)
- **pnpm**: `npm install -g pnpm`
- **Platform**: Build on the target OS when possible (e.g. Windows for .exe, macOS for .dmg), or use cross-compilation where supported

### 2. One-time workspace setup

From the **repository root**:

```bash
pnpm install
```

If the frontend build fails with missing native modules (e.g. on macOS ARM), add optional deps and reinstall:

```bash
# Optional deps are in artifacts/browser-automation/package.json; ensure lockfile is updated
pnpm install --no-frozen-lockfile
```

### 3. Build the frontend (required before packaging)

```bash
# From repo root
cd artifacts/browser-automation
PORT=5173 BASE_PATH=/ pnpm run build
cd ../..
```

Output: `artifacts/browser-automation/dist/public/` (used by the Electron app and by the installer).

### 4. Build the Electron app and installers

```bash
cd electron-desktop
npm install
npx playwright install chromium
```

Then build the installer for your platform:

| Goal | Command | Output |
|------|---------|--------|
| **Windows (.exe)** | `npm run dist:win` | `electron-desktop/dist-electron/` |
| **macOS (.dmg)** | `npm run dist -- --mac` | `electron-desktop/dist-electron/` |
| **Linux (AppImage)** | `npm run dist -- --linux` | `electron-desktop/dist-electron/` |

Full build (frontend + server bundle + installer):

```bash
npm run dist:win   # Windows
# or
npm run dist -- --mac    # macOS
npm run dist -- --linux  # Linux
```

The `dist` script runs `build:frontend` and `build:server` then runs electron-builder, so you can run `npm run dist:win` from `electron-desktop` after the frontend has been built at least once (or it will run the build as part of the script).

### 5. Production configuration

- **License**: Use a valid license key (or set `LICENSE_API_URL` for your own server). Demo keys are in the README.
- **Proxy**: Configure proxies in the app (Proxy Nodes). Turn **Proxy Net** ON in Command Deck and optionally **Rotate Proxies** so traffic uses proxy countries.
- **Data**: App data (license, window size, etc.) is stored in the OS user data directory (e.g. `~/Library/Application Support/browser-automation-tool` on macOS).

### 6. Distributing the built app

- **Windows**: Share the `.exe` installer from `dist-electron/` (e.g. `Browser Automation Tool Setup 1.0.0.exe`). Users run it and install.
- **macOS**: Share the `.dmg` from `dist-electron/`. Users open the DMG and drag the app to Applications.
- **Linux**: Share the `.AppImage` from `dist-electron/`. Users make it executable (`chmod +x`) and run it.

### 7. Optional: code signing (recommended for production)

- **Windows**: Sign the installer with a code-signing certificate (e.g. via electron-builder `win.certificateFile`, `win.certificatePassword`) to avoid SmartScreen warnings.
- **macOS**: Sign and notarize the app (Apple Developer account) so Gatekeeper allows it. Configure `mac.identity` and notarization in electron-builder.

### 8. Production checklist

- [ ] Frontend built: `artifacts/browser-automation/dist/public/` exists
- [ ] Playwright Chromium installed: `npx playwright install chromium` run in `electron-desktop`
- [ ] Installer built for target platform and tested on a clean machine
- [ ] **Proxy Net** and **Rotate Proxies** enabled in app when using proxies so traffic goes through proxy countries
- [ ] License key configured if using the built-in license system

---

## Building for Other Platforms

```bash
# macOS (.dmg)
npm run dist -- --mac

# Linux (.AppImage)
npm run dist -- --linux
```
