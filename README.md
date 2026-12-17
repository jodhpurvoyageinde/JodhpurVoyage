# Jodhpur Voyage — Full-Stack Travel Agency & CMS

Full-stack web application and Admin CMS for **Jodhpur Voyage**, a French-language travel agency specializing in tailor-made circuits across Rajasthan, India, Nepal, and Bhutan.

---

## 📁 Project Structure

```text
JodhpurVoyage/
├── frontend/          # React 19 + Vite 8 + React Router 7 SPA + Admin CMS
├── backend/           # Node.js + Express + MongoDB (Mongoose) REST API
├── backup/            # Full backup of the legacy static site and original project
└── README.md          # Project overview, setup, and issue tracker
```

---

## 🛠️ Tech Stack

### Frontend (`frontend/`)
- **Framework:** React 19 (`^19.2.8`), Vite 8 (`^8.3.0`)
- **Routing:** React Router DOM v7 (`^7.18.4`) with clean SEO URLs, legacy `.html` redirects, and dynamic `CustomUrlResolver`
- **HTTP Client:** Axios (`^1.20.0`)
- **Linting:** `oxlint`
- **Features:**
  - Public website: Home (Hero & Itinerary sliders, Mega Menu), Tours & Tour Details, Destinations & Categories, Tailor-Made Trip Builder (`VoyageSurMesure`), Reviews (`Commentaires`), Blog, Team (`NotreEquipe`), Practical Info (`InfosPratiques`), Contact
  - Admin CMS (`/admin/*`): Dashboard, Bookings, Tours, Destinations, Reviews, Blogs, Inquiries, SEO Manager, Custom URLs, Mega Menu CMS, Dynamic Pages CMS, Hero & Itinerary Sliders, Password Management

### Backend (`backend/`)
- **Runtime & Framework:** Node.js (ES Modules), Express (`^4.21.2`)
- **Database:** MongoDB with Mongoose (`^8.9.5`) + In-Memory fallback (`store.js`)
- **Auth:** JWT (`jsonwebtoken`) + `bcryptjs`
- **Media & Email:** `multer` + `cloudinary` (with local `backend/uploads/` fallback), `nodemailer`
- **API Prefix:** Configurable via `API_PREFIX` (default `/api`)

---

## 🚀 Local Development Setup

### 1. Backend
```bash
cd backend
npm install
# Configure backend/.env (see backend/.env.example)
npm run dev
```
- Runs on `http://localhost:5000`
- Health check: `GET http://localhost:5000/api/health`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
- Runs on `http://localhost:5173`
- Production build: `npm run build`
- Linter: `npm run lint`

---

## ⚠️ Known Issues to Fix

A code & build audit of `backend/` and `frontend/` identified the following issues to resolve:

### 1. Workspace & Path Breakage (`backend/`)
- **Unused/broken local package reference:** `backend/package.json` includes `"jodhpur-voyage-root": "file:.."` pointing to the root directory, which no longer contains a `package.json`.
- **Broken `/images` static mount:** `backend/server.js` mounts `/images` from `path.join(__dirname, '../images')`, which no longer exists in root (legacy static assets are in `backup/images/` and frontend assets are in `frontend/public/images/`).

### 2. Environment & Hardcoded URLs (`frontend/`)
- **Local dev hits production API:** `frontend/.env.development` sets `VITE_API_URL=https://apijodhpurvoyage.syspolyindia.com/api` instead of `http://localhost:5000/api`.
- **Hardcoded URLs in code:**
  - `frontend/src/services/api.js` falls back to `https://apijodhpurvoyage.syspolyindia.com/api`.
  - `frontend/vite.config.js` (`dynamicSeoPlugin`) hardcodes `https://jodhpurvoyage.onrender.com/api` and `https://jodhpurvoyage.com/...` canonical URLs.
  - Pages (`NotreEquipe.jsx`, `InfosPratiques.jsx`, `Commentaires.jsx`, `Contact.jsx`) and `SEO.jsx` contain hardcoded `https://www.jodhpurvoyage.com/...` asset/schema URLs.

### 3. Security & Auth (`backend/`)
- **JWT fallback & overly permissive user fallback:** `backend/middleware/authMiddleware.js` falls back to a hardcoded JWT secret (`jodhpur_voyage_super_secret_jwt_key_2026`) and assigns `role: 'admin'` if a decoded token user is not found in DB or `memoryStore`.
- **Hardcoded bootstrap credentials:** `backend/routes/authRoutes.js` contains hardcoded fallback admin credentials (`admin@jodhpurvoyage.com` / `admin123456`).
- **Open CORS:** `backend/server.js` uses `cors({ origin: '*' })` without environment-based origin restrictions.

### 4. In-Memory Fallback Gaps (`backend/store.js`)
- `memoryStore` only initializes `users`, `tours`, `destinations`, `reviews`, `blogs`, `bookings`, `contacts`, `seo`, and `heroSliders` — other CMS collections (e.g., Mega Menu, Pages, Custom URLs) are not represented in `memoryStore`.

### 5. Frontend Lint & Bundle Size (`frontend/`)
- **`oxlint` warnings (`114` warnings):**
  - `AdminTours.jsx`: `react(immutability)` warning (`combinedCategories` accessed during its own initialization).
  - Multiple `react(set-state-in-effect)` and `react-hooks/exhaustive-deps` warnings (`SEO.jsx`, `BlogDetail.jsx`, `AdminTours.jsx`, etc.).
  - Unused variables, unused imports, and empty `catch (e) {}` blocks across components and `vite.config.js`.
- **Large production bundle:** `npm run build` outputs a single `1,036.03 kB` JS chunk (`dist/assets/index-*.js`) with no route-level code splitting (`React.lazy`).
