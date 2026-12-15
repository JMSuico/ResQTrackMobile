# ResQTrack — Full Roles & Permissions Guide

> **Platform:** ResQTrack Incident AI System Detection (Katipunan, Zamboanga del Norte)  
> **Backend Role Enums (`ResQTrackEnums.cs`):**
> - `UserRole`: `LDRRMO_Admin = 1`, `Responder = 2`, `Civilian = 3`
> - `ResponderUnitType`: `None = 0`, `LDRRMO = 1`, `RHU = 2`, `FIRE = 3`, `PNP = 4`, `Security = 5`
> - `AccountStatus`: `Pending = 0`, `Verified = 1`, `Suspended = 2`

---

## 1. Multi-Port Role-Based Portal Architecture

Each role connects to its own dedicated frontend port, all backed by the same `.NET 10` API (`:1999`):

| Role / Agency | `UserRole` | `ResponderUnitType` | Portal Port | Web / Mobile Entry |
| :--- | :--- | :--- | :--- | :--- |
| **Civilian** | `Civilian` (`3`) | `None` (`0`) | **`:1998`** | `http://localhost:1998/login` (Mobile & Web) |
| **RHU (Medics / Health)** | `Responder` (`2`) | `RHU` (`2`) | **`:1997`** | `http://localhost:1997/login` (Mobile & Web) |
| **FIRE (BFP)** | `Responder` (`2`) | `FIRE` (`3`) | **`:1997`** | `http://localhost:1997/login` (Mobile & Web) |
| **PNP (Police)** | `Responder` (`2`) | `PNP` (`4`) | **`:1997`** | `http://localhost:1997/login` (Mobile & Web) |
| **LDRRMO Admin** | `LDRRMO_Admin` (`1`) | `LDRRMO` (`1`) | **`:1996`** | `http://localhost:1996/admin/login` (Command Center Web) |

---

## 2. Role-by-Role Capabilities & Rules

### A. Civilian (`UserRole.Civilian` — Port `:1998`)
- **Purpose:** Community emergency reporting, live GPS distress beacon, and personal incident tracking.
- **Registration & Auto-Approval:**
  - Registers via the 5-phase registration flow (`#phase-1-role` -> `#phase-5-review`) with a **mandatory** Gov ID type selection (`Choose ID Type` cannot be skipped) + Front/Back ID scan + 4-pose live facial capture.
  - **Auto-Approved (`Verified`)** immediately when paired Gov ID + Facial HMAC tokens pass AI verification; falls back to `Pending` if AI is unavailable.
- **Login Methods:**
  - Email + Password, **1:1 Biometric Login** (email + live camera), or **1:N Biometric Scan** (no email).
- **Core Features:**
  - Submit emergency incident reports with camera/gallery evidence, live GPS coordinates + Plus Code, and optional **`Contact Number (Optional)`** (`reporterContactNumber`) + emergency **`Secondary Contact`** (`secondaryContactName` / `secondaryContactPhone`).
  - Activate the **1-BPM Distress Beacon** (`(0, 0)` Null Island GPS glitches are blocked by backend).
  - Track **My Reports** and real-time dispatch status.
- **Restrictions:**
  - Cannot access `:1997` (Responders) or `:1996` (Admin).
  - Cannot view Police Blotter entries (`PoliceBlotters` is `null` on `ReportResponse`).

---

### B. Responders (`UserRole.Responder` — Port `:1997`)
All three field responder agencies share `:1997`, but **strictly enforce agency-level permissions**:

#### 1. PNP (Philippine National Police — `ResponderUnitType.PNP`)
- **Exclusive Feature — Police Blotter (`POST` / `GET /api/responder/blotter`):**
  - **PNP-Only** (plus `LDRRMO_Admin` read/oversight). `FIRE` and `RHU` receive `403 Forbidden`.
  - Can file standalone or incident-linked Police Blotter entries.
  - Includes **`IsSuspectEscaping`** (`"Suspect Trying to Escape / Fleeing"`) toggle.
  - Submitting a Police Blotter (especially with `IsSuspectEscaping = true`) **automatically creates a `BLT-*` Submitted Report** (`PnpOnly = true`, `Critical` severity when escaping) that appears in **Admin (`:1996`)** and **PNP (`:1997`)** Submitted Reports feeds — and inherits the linked report's coordinates if none were manually supplied.
- **Other Features:**
  - View assigned dispatches, update unit status (`OnDuty`, `Dispatched`, `Standby`), inspect incident details including Civilian **`reporterContactNumber`** and **`secondaryContactPhone`**, and submit **Request Deploy** (without `Evidence URL` field).

#### 2. FIRE (Bureau of Fire Protection — `ResponderUnitType.FIRE`)
- **Core Features:**
  - Receive fire/rescue dispatches, view live map markers & civilian contact numbers (`reporterContactNumber`, `secondaryContactPhone`), update incident/unit status, and submit **Request Deploy** (no `Evidence URL` field).
- **Restrictions:**
  - **No Police Blotter access** (`403 Forbidden` on `/api/responder/blotter`).
  - Does **not** see `PnpOnly` blotter reports or `ReportResponse.PoliceBlotters`.

#### 3. RHU (Rural Health Unit / Medics — `ResponderUnitType.RHU`)
- **Core Features:**
  - Receive medical emergency dispatches, view live map markers & civilian contact numbers (`reporterContactNumber`, `secondaryContactPhone`), update incident/unit status, and submit **Request Deploy** (no `Evidence URL` field).
- **Restrictions:**
  - **No Police Blotter access** (`403 Forbidden` on `/api/responder/blotter`).
  - **PCR (Patient Care Record) has been completely removed** from UI, API, and database.
  - Does **not** see `PnpOnly` blotter reports or `ReportResponse.PoliceBlotters`.

*(Note on Responder Registration: `Responder` accounts for `RHU`, `FIRE`, and `PNP` can auto-approve with paired Gov ID + Facial HMAC tokens. `DutyUnits` auto-heals to 4 default units if the DB was wiped.)*

---

### C. LDRRMO Admin (`UserRole.LDRRMO_Admin` — Port `:1996`)
- **Purpose:** Central Katipunan Command Center, dispatch orchestration, user/account governance, and map intelligence.
- **Core Features:**
  - **Strategic Command Map (`:1996`):** Live incident markers, responder unit locations, Civilian contact numbers (`reporterContactNumber`), and map layer switching (`Hybrid`, `Roadmap`, `Satellite`, `Terrain`, `Traffic`).
  - **Submitted Reports & Incidents:** View all civilian reports, responder reports, and **PNP Police Blotter (`BLT-*` / `[SUSPECT ESCAPING]`)** reports, including `reporterContactNumber` and `secondaryContactPhone`.
  - **User & Biometric Verification:** Approve/suspend `Pending` accounts, inspect `ViewUserDetailModal` (with primary + secondary contact), and manage `DutyUnits`.
  - **AI Auto-Dispatch & Triage:** Uses `ClaudeAutoDispatchResponderStrategy` (Proximity `0.45` + Unchosen-Unit Fairness Rotation `0.35` + Workload `0.20`).
- **Security Hard-Block:**
  - `LDRRMO_Admin` accounts are **hard-blocked (`403 ROLE_FORBIDDEN`)** from self-registering or AI auto-approving via public `/api/register`. Only the seeded/default Admin account exists unless explicitly promoted in DB.

---

## 3. Quick Permission Matrix

| Feature | Civilian (`:1998`) | RHU (`:1997`) | FIRE (`:1997`) | PNP (`:1997`) | LDRRMO Admin (`:1996`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Submit Emergency Report + Optional Contact | Yes | No | No | No | View / Triage |
| Live 1-BPM Distress Beacon | Yes | No | No | No | Monitor on Map |
| See Civilian Contact & Secondary Contact | Own Only | Yes | Yes | Yes | Yes |
| Request Deploy (No Evidence URL) | No | Yes | Yes | Yes | Approve / Dispatch |
| **Police Blotter + Suspect Escaping** | **No** | **No (403)** | **No (403)** | **Yes** | **Yes (Oversight)** |
| Biometric Login (1:1 & 1:N) | Yes | Yes | Yes | Yes | Yes (if enrolled) |
| Public Self-Registration + AI Auto-Approve | Yes | Yes | Yes | Yes | **Blocked (403)** |
| PCR (Patient Care Record) | Removed | Removed | Removed | Removed | Removed |
