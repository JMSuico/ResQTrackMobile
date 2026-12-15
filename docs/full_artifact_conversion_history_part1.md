# Full Artifact Conversation History — Part 1: System Knowledge & Completed Work

> **Purpose:** Complete knowledge transfer for resuming on the **Acer Predator** laptop (`C:\Users\Mervin`) with Google / Gemini CLI.

---

## 1. Environment & Dual-PC Topology

- **Primary Dev Laptop (`provu` / Machenike Machcreator A):**
  - Main Repo: `C:\Users\provu\Desktop\INCIDENT AI SYSTEM DETECTION`
  - Mobile Repo: `C:\Users\provu\Desktop\ResQTrackMobile` (GitHub remote: `https://github.com/JMSuico/ResQTrackMobile.git`, branch `main`)
  - Installed Tools: `.NET SDK 10.0.400`, `Node v22.19.0`, `Docker 29.7.2` (daemon stopped on this laptop), `sqlcmd`, `adb.exe`, `cloudflared.exe`, `JAVA_HOME = Microsoft JDK 25`.
- **Docker & Phone Test PC (`Mervin` / Acer Predator):**
  - Main Repo: `C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQ`
  - Mobile Repo: `C:\Users\Mervin\OneDrive\Desktop\PROJECT SYSTEM\ResQTrackMobile`
  - Docker Containers (verified **UP & Healthy** via `docker compose ps`):
    - `resqtrack-admin-ui` (`:1996`)
    - `resqtrack-responders-ui` (`:1997`)
    - `resqtrack-civilian-ui` (`:1998`)
    - `resqtrack-api-backend` (`:1999`, healthy)
    - `resqtrack-postgres-primary` (`:5432`, PostgreSQL 16 Alpine, healthy)
    - `resqtrack-redis-cache` (`:6379`, Redis 7 Alpine, healthy)
  - Android Test Device: **Xiaomi/Redmi (`22101316G`)**
    - Developer Options **already enabled**: `USB debugging = ON`, `Install via USB = ON`, `USB debugging (Security settings) = ON`.
    - **Expo Go** installed from Google Play Store; `adb reverse` ports `8081, 1998, 1997, 1996, 1999` tested and working over USB.

---

## 2. Core System Stack & Architecture Facts

- **OpenCV Clarification:** `OpenCvSharp` (`sharpopencv`) and `Emgu.CV` are **NOT** installed or used anywhere in `Backend.csproj` or `Frontend/package.json`.
  - **Frontend Vision:** `@mediapipe/tasks-vision` (478-landmark FaceLandmarker, EAR blink, yaw/pitch), `tesseract.js` (WASM OCR), and pure TypeScript Canvas vision (`skinFaceTracker.ts`, Laplacian blur gate, Canny/Hough/homography ID rectification).
  - **Video/Image Frame Cache:** `BiometricFrameCacheStore` (`Frontend/src/Libs/Cache/biometricFrameCache.ts`) caches up to `60` frames per pose (`30-60 FPS`), prevents untracked noise from evicting tracked face frames, and uses a centered `50% x 60%` normalized face-oval fallback descriptor.
  - **Backend Caching & AI:** L1 `IMemoryCache` + L2 `IDistributedCache` (Redis 7 with 300ms TCP probe fallback to DistributedMemoryCache), Roboflow Serverless workflows (`person-faces/5` `"face"`, `philippine-ids/1` `"driver, postal, umid"`, `accident-and-non-accident-label-image-dataset/14` with 15-min cache), and Anthropic Claude (`claude-sonnet-4-6` primary + `claude-sonnet-5-5` failover; `claude-haiku-4-5-20251001` incident vision).

---

## 3. Completed Backend, Frontend & Database Changes (In `INCIDENT AI SYSTEM DETECTION`)

1. **Complete PCR (Patient Care Record) Removal:**
   - Removed `PatientCareRecord.cs`, `PatientCareRecords` DDL/DbSet/API endpoints/DTOs, `PatientCareRecordModal.tsx`, and all UI/test references (`PCR_HITS=0`).
2. **Civilian Optional Contact Number Visibility:**
   - Surfaced `reporterContactNumber` and `secondaryContactName`/`secondaryContactPhone` across `SatelliteCommandMap.tsx`, `SubmittedReportsPage.tsx`, `IncidentsPage.tsx`, `AdminDashboard.tsx`, `StrategicMapPage.tsx`, `ViewUserDetailModal.tsx`, `UnitIncidentsFeed.tsx`, `MyReportsPage.tsx`, and `ResponderDashboard.tsx`.
3. **Empty-DB (Default Admin Only) Safety, Biometric Parity & Roboflow Caching:**
   - `EMPTYDB.md`: Updated Option A to preserve `DutyUnits`, `IncidentFixtures`, `Settings`, and default Admin; added **Option E** to wipe sent reports/blotter/dispatch/alerts ONLY while preserving all User accounts & biometrics.
   - `RespondersService.cs` & `TriageService.cs`: Auto-heal empty `DutyUnits` via `DatabaseSeeder.EnsureDefaultFieldUnitsSeededAsync` (4 units: `RHU`, `FIRE`, `PNP`).
   - `AuthService.cs`: `ResolveEffectivePoseFramesJson` guarantees `CENTER` pose packaging and `READY` `BiometricEnrollment` on AI-verified registrations even if `PoseFramesJson` is omitted (while preserving manual-mode's zero-auto-enrollment rule).
   - `MultiLayerBiometricLoginStrategy.cs`: Added `User.FaceCapturePath` fallback scan (`Take(50)`) to **1:N** mode and shared `ShouldUseStrongCosineFallback` (`>= 0.85` 128-D cosine after borderline `>= 0.45` non-spoof Claude lighting check) across both 1:1 and 1:N.
   - `IncidentSceneAiStrategies.cs`: Added 15-min L1/L2 caching + Cache Poisoning Guard (`IsCacheableAccidentResult`) to `RoboflowServerlessAccidentDetectionStrategy`.
4. **PNP-Only Police Blotter & Escaping Suspect Alert + Request Deploy Cleanup:**
   - `RespondersController.cs`: `POST` and `GET /api/responder/blotter` enforce `ResponderUnitType.PNP` or `LDRRMO_Admin` (`403 Forbidden` for `FIRE` and `RHU`).
   - `PoliceBlotterEntry.cs`, `ResponderOpsDtos.cs`, `DatabaseSeeder.cs`, `PoliceBlotterModal.tsx`: Added `IsSuspectEscaping` flag + `"Suspect Trying to Escape / Fleeing"` classification.
   - `RespondersService.cs` & `ReportService.cs`: Standalone or escaping-suspect blotters create a `BLT-*` Submitted Report (`PnpOnly`, `Critical` when escaping), and `ReportResponse.PoliceBlotters` joins blotters for Admin & PNP only (`null` for `FIRE`, `RHU`, `Civilian`).
   - `RequestDeployPage.tsx`: Removed optional `Evidence URL` input and `formEvidenceUrl` state.
5. **Backend Location Accuracy Fixes (`docs/superpowers/plans/2026-12-15-backend-location-accuracy-fixes.md`):**
   - `OpenLocationCodeHelper.cs`: Added `IsValidWgs84Coordinate` (rejects `NaN`/out-of-range/Null Island `(0,0)`), `TryResolveCoordinates` (Plus Code recovery), and updated `FormatWithPlusCode` to replace mismatched leading Plus Codes instead of duplicating them.
   - `ReportService.cs`: Enforced coordinate validation/resolution + Plus Code sync in `CreateReportAsync`, and blocked `(0, 0)` GPS glitches in `RecordDistressBeaconAsync`.
   - `DispatchRequestService.cs` & `RespondersService.cs`: Resolved dispatch coordinates (falling back to linked `IncidentId`), and inherited linked report coordinates on `[SUSPECT ESCAPING]` blotter reports.

---

## 4. Mobile WebView App (`C:\Users\provu\Desktop\ResQTrackMobile`)

- Implemented Sign-In (`/login`) & Sign-Out (`POST /api/logout`) responsive WebView shell with:
  - `src/mobilePortalGuard.ts`: URL normalization, default `USB Civilian (localhost:1998)`, navigation guard blocking `/`, `/home`, `/landing`, `/register`, responsive viewport/CSS injection, and `buildSignOutScript`.
  - `src/NativeWebViewFrame.tsx`: Native Android/iOS `react-native-webview` wrapper with non-blocking top `loadingPill` (`onLoadProgress >= 0.55` / `ROUTE_SYNC` dismiss) + retry error state.
  - `src/NativeWebViewFrame.web.tsx`: Real-browser `430px` mobile `<iframe>` preview (`react-native-web` + `react-dom` installed).
  - `App.tsx` & `app.json`: Mobile top bar (`Server` presets + `Sign Out`), camera/location permissions, and `usesCleartextTraffic: true`.

---

## 5. Last Verified Build & Test Results (On Dev Laptop)

- **Backend Release Tests:** `dotnet test "Testing\Backend\Backend.Tests.csproj" -c Release --nologo -v minimal` -> **Passed: 218, Failed: 0, Skipped: 0, Total: 218 (`DOTNET_TEST_EXIT=0`, `23s`)**.
- **Security & Architecture Scan:** `run_challenge_checks.py` -> **`SCAN_EXIT=0`**, zero `.env*` / `*appsettings*` edits.
- **Main Frontend Build:** `npx tsc -b --force` (`TSC_EXIT=0`), `npm run build` (`BUILD_EXIT=0`, `2120` modules) — verified prior to backend-only location accuracy edits.
- **Mobile TypeScript:** `npx tsc --noEmit` inside `ResQTrackMobile` -> **`MOBILE_TSC_EXIT=0`** after final `NativeWebViewFrame.tsx` edit.
