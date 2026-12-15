# Full Artifact Conversation History — Part 2: Continuation Playbook (Acer Predator)

> **Purpose:** Exact next steps to run as soon as you log into Google / Gemini CLI on the **Acer Predator** (`C:\Users\Mervin`).

---

## 1. Sync Unpushed Local Work from Dev Laptop -> Acer Predator

Before testing on the Acer Predator, ensure both repositories match what was verified on the dev laptop (`provu`):

1. **Mobile Repo (`ResQTrackMobile`):**
   - Push the last 2 mobile updates from `C:\Users\provu\Desktop\ResQTrackMobile` (default `USB Civilian localhost:1998` + non-blocking `loadingPill` in `NativeWebViewFrame.tsx`):
     ```powershell
     cd "C:\Users\provu\Desktop\ResQTrackMobile"
     git add .
     git commit -m "Default to USB localhost:1998 and non-blocking WebView loader"
     git push origin main
     ```
   - Pull on Acer Predator:
     ```powershell
     cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile"
     git pull origin main
     ```

2. **Main ResQTrack Repo (`INCIDENT AI SYSTEM DETECTION` -> `ResQ`):**
   - Sync the Backend/Frontend changes (PCR removal, Civilian contact numbers, Empty-DB/Biometrics fixes, PNP-only Blotter + `IsSuspectEscaping`, RequestDeploy Evidence URL removal, and **Backend Location Accuracy fixes** in `OpenLocationCodeHelper.cs`, `ReportService.cs`, `DispatchRequestService.cs`, `RespondersService.cs`) to `C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQ`.
   - When the Acer Predator has internet, rebuild the backend container so `resqtrack-api-backend` picks up the new C# code:
     ```powershell
     cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQ"
     docker compose up -d --build
     ```
   *(When offline and images are already built, start with `docker compose up -d` without `--build`.)*

---

## 2. Resolve the Active Mobile Blocker (`Compiling JS failed: 896:2:unrecognized Unicode character \u8`)

On the last mobile run, **Expo Go** (`host.exp.exponent`) on Xiaomi/Redmi `22101316G` threw:
`Compiling JS failed: 896:2:unrecognized Unicode character \u8` on `transform.engine=hermes&transform.bytecode=1`.

**Why:** `ResQTrackMobile` is on **Expo SDK 58 (`expo@58.1.1`, `react-native@0.88.1`)**, while Play Store **Expo Go** on the phone uses a different SDK/Hermes version.

### Choose One Path to Continue on the Acer Predator:

#### Path A (Recommended for Defense & Offline Reliability): Build Standalone APK via EAS Cloud
No local Android SDK/NDK/JDK 17 needed (~30–50 MB final `.apk`), matches SDK 58 Hermes 100%, and does not use Expo Go:
```powershell
cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile"
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```
Install the resulting `.apk` on `22101316G`, plug in via USB, run `adb reverse tcp:1998 tcp:1998` + `adb reverse tcp:1999 tcp:1999`, and open **ResQTrack** directly.

#### Path B (Direct USB Native Build): `npx expo run:android`
Requires **JDK 17** (not JDK 25) + Android SDK Build-Tools/NDK (~2–4 GB first-time download):
```powershell
cd "C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile"
npx expo run:android
```

#### Path C (Keep Using Expo Go): Align SDK Version to Phone's Expo Go
1. Open **Expo Go** on `22101316G` -> **Settings / Profile** -> note the **Supported SDK** version (for example SDK 52, 53, or 54).
2. Ask Gemini CLI on the Acer Predator to align `ResQTrackMobile/package.json` to that exact Expo SDK version (`npx expo install expo@~<SDK>.0.0 --fix`), then re-run `npx expo start --localhost --android --clear`.

---

## 3. Daily USB Launch Sequence on the Acer Predator

Whenever you plug in Xiaomi/Redmi `22101316G` via USB (with **USB debugging** ON, **USB Tethering** OFF, and USB mode set to **File transfer**):

```powershell
$env:Path += ";$env:LOCALAPPDATA\Android\Sdk\platform-tools"
adb devices
adb reverse tcp:8081 tcp:8081
adb reverse tcp:1998 tcp:1998
adb reverse tcp:1997 tcp:1997
adb reverse tcp:1996 tcp:1996
adb reverse tcp:1999 tcp:1999
```

*(Note: If running Metro over slow/offline PC internet, also set `$env:EXPO_OFFLINE = "1"` before `npx expo start --localhost --android`.)*

---

## 4. Pre-Defense Live Verification Checklist

1. **Clear Test Reports Only (Keep Registered Users & Biometrics):**
   ```powershell
   docker exec -i resqtrack-postgres-primary psql -U postgres -d ResQTrackDb -c "TRUNCATE TABLE \"ReportEvidences\", \"ReportFeedbacks\", \"AlertReadStates\", \"PoliceBlotterEntries\", \"DispatchRequests\", \"Reports\" RESTART IDENTITY CASCADE; UPDATE \"DutyUnits\" SET \"Status\" = 1;"
   docker exec -i resqtrack-redis-cache redis-cli FLUSHALL
   ```
2. **Verify Accurate GPS Sending (Defense Fix):**
   - Submit an incident report from the **Android phone** (hardware GPS ON, over `adb reverse` `http://localhost:1998` or `cloudflared` HTTPS) — avoid sending from a laptop browser (which guesses IP location).
   - Confirm the Plus Code and latitude/longitude match the phone's real location and that `0, 0` coordinates are rejected (`400 BadRequest`).
3. **Verify Role & Feature Isolation:**
   - **PNP Portal (`:1997`):** Submit a Police Blotter with **Suspect Trying to Escape** checked -> verify it joins Submitted Reports for **Admin (`:1996`)** and **PNP**, and is **hidden** from **FIRE**, **RHU (Medics)**, and **Civilians**.
   - **Request Deploy (`:1997`):** Confirm optional `Evidence URL` field is removed.
   - **Biometric 1:1 & 1:N Login:** Register a new user with live camera/Gov ID -> sign in via Biometric Login (`1:1` and `1:N`) immediately.
4. **Optional Speed Optimization on Acer Predator:**
   - Moving `ResQ` and `ResQTrackMobile` out of `OneDrive\Desktop` (for example to `C:\ResQ` and `C:\ResQTrackMobile`) eliminates Windows OneDrive sync lag during Docker Vite polling and Metro bundling.
