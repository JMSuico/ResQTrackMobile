# ResQTrack Mobile — What To Do & What To Do Next

> **Mobile Repo (Dev Laptop):** `C:\Users\provu\Desktop\ResQTrackMobile`  
> **Mobile Repo (Acer Predator):** `C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile`  
> **GitHub Remote:** `https://github.com/JMSuico/ResQTrackMobile.git` (`main`)

---

## 1. What the Mobile App (`ResQTrackMobile`) Does Today

`ResQTrackMobile` is a **Sign-In & Sign-Out Responsive Mobile WebView Shell** built with Expo + `react-native-webview` that connects directly to your running ResQTrack backend & frontend containers:

- **Default Startup Route:** Opens directly to **`http://localhost:1998/login`** (`USB Civilian (localhost:1998)`), ready for USB `adb reverse` testing.
- **Built-in Role / Server Switcher (`Server` button in top bar):**
  - `USB Civilian (localhost:1998)` — **Civilian role** over USB `adb reverse`
  - `LAN Civilian (:1998)` — **Civilian role** over Wi-Fi (`192.168.254.131:1998`)
  - `USB Responder (localhost:1997)` — **Responder role (`RHU` / `FIRE` / `PNP`)** over USB `adb reverse`
  - `LAN Responder (:1997)` — **Responder role (`RHU` / `FIRE` / `PNP`)** over Wi-Fi (`192.168.254.131:1997`)
  - Custom URL input — Also supports `cloudflared` `https://...` tunnel URLs or `:1996/admin/login` if needed.
- **Navigation Lock (`src/mobilePortalGuard.ts`):**
  - Blocks landing/marketing and registration pages (`/`, `/home`, `/landing`, `/register`, `/register.html`) and hides links/buttons to them inside the WebView.
  - Allows **Sign In** (`/login`), authenticated role dashboards (`/dashboard`, `/civilian`, `/responder`, `/incidents`, `/responders`, `/admin`), and **Sign Out** (`POST /api/logout` + WebView storage/cache clear).
- **Non-Blocking Loader (`src/NativeWebViewFrame.tsx`):**
  - Uses a compact top `Connecting...` pill instead of a full-screen white overlay so the `/login` page renders as soon as it paints (`onLoadProgress >= 0.55` or `ROUTE_SYNC`).
- **Hardware Permissions (`App.tsx` + `app.json`):**
  - Requests **Camera** (for live Biometric Login / ID / incident photo capture) and **Foreground GPS Location** (for accurate incident coordinates from the phone's real GPS chip).

---

## 2. How to Test Each Role on the Android Phone

1. **For Civilian Testing:**
   - Leave preset on `USB Civilian (localhost:1998)`.
   - Sign in with a verified Civilian account (or Biometric Login).
   - Submit a test report with **GPS turned ON** on the phone to verify accurate coordinates + optional contact number.
2. **For Responder Testing (`PNP`, `FIRE`, `RHU`):**
   - Tap **`Server`** in the top-right bar of `ResQTrackMobile` -> select **`USB Responder (localhost:1997)`**.
   - Sign in as a **PNP**, **FIRE**, or **RHU** account:
     - **PNP:** Verify Police Blotter + `Suspect Trying to Escape` creates a `BLT-*` report.
     - **FIRE / RHU:** Verify Police Blotter is blocked/hidden and `Evidence URL` is removed from Request Deploy.
3. **Switching Roles / Accounts:**
   - Tap **`Sign Out`** in the top-right bar (calls `POST /api/logout`, clears WebView storage/session, and returns cleanly to `/login`).

---

## 3. What To Do Next (Step-by-Step on the Acer Predator)

### Step 1: Push & Pull the Latest Mobile Fixes
First, on your **dev laptop (`provu`)**, push the latest `App.tsx` and `NativeWebViewFrame.tsx` changes:
```powershell
cd "C:\Users\provu\Desktop\ResQTrackMobile"
git add .
git commit -m "Default to USB localhost:1998 and non-blocking WebView loader"
git push origin main
```
Then on your **Acer Predator (`Mervin`)**, pull them:
```powershell
cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile"
git pull origin main
```

### Step 2: Fix the Expo Go Hermes Error (`Compiling JS failed: 896:2:unrecognized Unicode character \u8`)
Play Store **Expo Go** on Xiaomi/Redmi `22101316G` threw a Hermes bytecode mismatch error because `ResQTrackMobile` is currently on **Expo SDK 58 (`expo@58.1.1`)**. Pick **one** of these 3 paths:

- **Option A — Build Standalone Installable APK via EAS Cloud (Recommended, ~30–50 MB APK, no Expo Go needed):**
  ```powershell
  cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile"
  npm install -g eas-cli
  eas login
  eas build:configure
  eas build -p android --profile preview
  ```
  Download & install the `.apk` on the phone. Once installed, you **never need Metro (`8081`) or Expo Go** — just plug in USB, run `adb reverse`, and tap the **ResQTrack** app icon!

- **Option B — Direct USB Native Build (`npx expo run:android`):**
  Requires **JDK 17** and Android SDK Build-Tools/NDK (~2–4 GB first download):
  ```powershell
  cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile"
  npx expo run:android
  ```

- **Option C — Keep Using Expo Go (Fastest if you don't want to build an APK):**
  1. Open **Expo Go** on the phone -> **Settings / Profile** -> check the **Supported SDK** version (for example SDK 52, 53, or 54).
  2. Ask Gemini CLI on the Acer Predator to downgrade/align `ResQTrackMobile` to that exact Expo SDK (`npx expo install expo@~<SDK>.0.0 --fix`) and run:
     ```powershell
     npx expo start --localhost --android --clear
     ```

### Step 3: Daily USB Command Block (Run Every Time You Plug In the Phone)
Make sure **USB debugging = ON**, **USB Tethering = OFF**, and USB mode = **File transfer**:
```powershell
$env:Path += ";$env:LOCALAPPDATA\Android\Sdk\platform-tools"
adb devices
adb reverse tcp:8081 tcp:8081
adb reverse tcp:1998 tcp:1998
adb reverse tcp:1997 tcp:1997
adb reverse tcp:1996 tcp:1996
adb reverse tcp:1999 tcp:1999
```
*(If using a standalone APK from Option A, `tcp:8081` is not needed, only `1998`, `1997`, `1996`, `1999`.)*

### Step 4: Sync & Rebuild Main `ResQ` Backend on Acer Predator
1. Copy/pull the latest `INCIDENT AI SYSTEM DETECTION` backend/frontend changes into `C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQ`.
2. Rebuild and start containers when online:
   ```powershell
   cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQ"
   docker compose up -d --build
   ```
3. Verify all 6 containers are healthy with `docker compose ps` (`:1996`, `:1997`, `:1998`, `:1999`, `:5432`, `:6379`).
