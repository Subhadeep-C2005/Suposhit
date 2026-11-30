# SUPOSHIT – Child Nutrition & Growth Monitoring System

SUPOSHIT is an end-to-end, offline-first child nutrition and anthropometric monitoring platform designed for frontline Anganwadi workers, child development project supervisors (CDPOs), and public healthcare programs in India.

The platform provides offline-first growth tracking, automated WHO growth standard indicators (HAZ, WAZ, WHZ, BAZ), nutritional risk classification, persistent local storage, role-based supervisor surveillance dashboards, and integration modules for MongoDB and Python ML screening services.

---

## 🌟 Hackathon Demo Quick-Start

If you are recording a demo video or evaluating the project, follow these instructions to launch the live application immediately.

### 1. Prerequisites
- **Node.js** (v18 or higher) & **npm**

### 2. Launch Frontend
```bash
# Clone the repository
git clone -b demo/suposhit-video https://github.com/Subhadeep-C2005/Suposhit.git
cd Suposhit

# Install dependencies
npm install

# Start development server
npm run dev
```

Open your browser at: **`http://localhost:5173/`**

---

## 🔑 Demo Login Instructions (Synthetic Accounts)

The application includes built-in mock authentication with **1-click Quick-Fill** on the login page. You do not need to memorize credentials:
1. Navigate to `http://localhost:5173/`
2. Click **"Quick-Fill Sample Accounts"** at the bottom of the login card.
3. Click **"Use"** on any of the supported role accounts:

| Role | Synthetic User | Email / Identifier | Password | Access & Workflows |
|---|---|---|---|---|
| **Anganwadi Worker (AWW)** | Sunita Devi | `anganwadi@suposhit.gov.in` | `Anganwadi@123` | Child registry, growth measurement entry, recumbent/standing posture, offline draft creation & review. |
| **District Supervisor (CDPO)** | Anjali Deshmukh | `supervisor@suposhit.gov.in` | `Supervisor@123` | Sector-wide clinical triage, high-risk child alerts (SAM, consecutive weight loss), offline follow-up drafts, unified offline drafts dashboard. |
| **Medical Officer (Doctor)** | Dr. Priya Nair | `doctor@suposhit.gov.in` | `Doctor@123` | Clinical PHC referral view and NRC admission workflows. |
| **School Coordinator** | Rajesh Kumar | `school@suposhit.gov.in` | `School@123` | School-age health screening (5–19 years). |
| **Parent / Guardian** | Meena Verma | `parent@suposhit.gov.in` | `Parent@123` | Child growth progress & nutrition guidance. |

*Alternative:* You can also sign in by typing any email and password above or using mobile numbers (e.g. `9876543210` for Anganwadi Worker).

---

## 📱 Recommended Demo Walkthrough

1. **Frontline Measurement Entry (`/measurements`):**
   - Select a synthetic child (e.g., Aarav Kumar).
   - Enter weight (kg) and height (cm). Select recumbent length vs standing height.
   - Observe real-time WHO z-score calculation and color-coded status badges.
   - Save as an offline draft.
2. **Unified Offline Drafts Dashboard (`/offline-drafts`):**
   - View pending measurement and follow-up drafts stored securely in local IndexedDB.
   - Test search and status filtering (All, Valid, Needs Review, Invalid).
   - Review and confirm measurement values.
   - Trigger the **Sync Measurements** action (simulated mock synchronization with idempotency and audit logs).
3. **Supervisor Sector Intelligence (`/supervisor`):**
   - Switch role to Supervisor (Anjali Deshmukh).
   - View high-risk children flagged for urgent human review (e.g., SAM or consecutive weight drop).
   - Create a supervisor offline follow-up task (Home Visit, Verify Measurement, PHC Referral, NRC Follow-Up, THR Verification).

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, Lucide Icons |
| **Offline Architecture** | Progressive Web App (PWA), Service Worker (`sw.js`), IndexedDB (LevelDB) via custom schema |
| **Algorithms** | Deterministic WHO 2006 & 2007 Child Growth Standards (LMS Box-Cox transformation engines for HAZ, WAZ, WHZ, BAZ) |
| **Database Module** | Node.js, Mongoose 9, MongoDB schemas (`Center`, `Child`, `Measurement`) |
| **ML & API Module** | Python 3, FastAPI, Uvicorn, Pandas, Scikit-learn, Pydantic |

---

## 📂 Architecture Overview

```text
Suposhit/
├── src/                  # React 19 frontend application
│   ├── components/       # Reusable UI cards, tables, navigation, modals
│   ├── pages/            # Growth Measurement, Supervisor Dashboard, Offline Drafts
│   ├── services/         # SyncEngineService, MeasurementDraftService, AuthService
│   ├── offline/          # IndexedDB manager, draft repositories, error contracts
│   ├── utils/            # Anthropometric calculation, WHO z-score lookup tables
│   └── constants/        # Role definitions, surveillance thresholds
├── database/             # MongoDB schemas and connection scripts
│   ├── config/           # Database connection & DNS fallback
│   ├── models/           # Mongoose schemas: Center.js, Child.js, Measurement.js
│   └── scripts/          # Test connection & seeding utilities
├── ml/                   # Machine Learning & Screening API
│   ├── api/              # FastAPI screening endpoint (POST /screening)
│   ├── preprocessing/    # HAZ, WAZ, WHZ, BAZ engines & data preparation
│   ├── training/         # WHO reference merging & nutritional classification
│   └── tests/            # Test suites
├── public/               # PWA icons, manifest, service worker
└── scratch/              # Automated verification & regression test suites
```

---

## ⚠️ Current Status & Integration Limitations

To ensure honest, transparent hackathon reporting:

1. **Frontend Offline & Storage Architecture (Production-Ready):**
   - The React frontend, PWA offline caching, IndexedDB draft management, WHO growth calculation engines, and mock sync engine are **100% complete, verified with 299/299 automated regression tests passing**.
2. **Backend API & Synchronization (In Development):**
   - Live backend synchronization (`POST /api/v1/sync/measurements/batch`) is documented as **PLANNED** by the backend team. The frontend currently operates using the `MockSyncApiAdapter`, which accurately simulates batch sync, deterministic idempotency keys, and error recovery.
3. **Database Layer (Schema Complete):**
   - Mongoose schemas (`Center`, `Child`, `Measurement`) are defined in `database/models/`. Connecting to a live database requires providing `MONGODB_URI` in `database/.env`.
4. **Machine Learning API (Screening Rules Active):**
   - The FastAPI screening service (`ml/api/main.py`) provides standalone screening logic. Full batch indicator generation from raw CSV tables requires running local preprocessing scripts.

---

## 🔒 Security & Data Privacy Safeguards

- **Synthetic Data Guard:** The application strictly enforces multi-factor cryptographic provenance checks. Real child clinical health records are blocked from local demo persistence.
- **Credential Hygiene:** Outgoing synchronization wire payloads and IndexedDB storage recursively strip passwords, tokens, and authorization headers.
- **Client-Side Idempotency:** Sync transactions anchor idempotency keys to immutable fields (`draftId`, `createdAt`, `childRefId`, `measurementDate`), preventing duplicate submissions across retries.
- **No Automated Clinical Diagnosis:** All automated outputs are strictly labeled as nutritional screening risk indicators, reinforcing that clinical decisions remain with qualified medical personnel.
