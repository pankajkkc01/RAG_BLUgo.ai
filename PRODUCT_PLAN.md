# BLUgo — MVP Plan of Action
### AI Business Advisor for Small & Medium Scale Businesses

---

## VISION
BLUgo gives small and medium businesses an AI-powered business advisor.
Users ask questions, BLUgo answers — via text and voice. No document upload for users.
Admin manages the knowledge base (docs) behind the scenes.
BLUgo is Rahul Jain's (Founder, Business Coaching India) coaching intelligence delivered as a premium AI product.

---

## MVP SCOPE (What we are building now)

| Feature | In MVP |
|---|---|
| Landing page (Next.js) | YES — DONE |
| Signup / Login (JWT) | YES — DONE |
| Pricing plans (Free, Gold, Platinum) | YES — DONE (gating post-MVP) |
| Chat — text response | YES — DONE (wired to backend) |
| Chat — voice response | YES (backend ready, frontend toggle post-MVP) |
| Per-user chat threads | YES — DONE |
| User document upload | NO — admin only |
| Stripe payments | NO — post MVP |
| Admin panel | NO — post MVP |
| CRAG architecture | NO — post MVP |

---

## TECH STACK

| Layer | Technology | Status |
|---|---|---|
| Frontend | Next.js 14 (App Router) + Tailwind CSS only (no shadcn, no axios) | ✅ DONE |
| Backend API | FastAPI (existing — extended with JWT auth + threads) | ✅ DONE |
| Database | PostgreSQL (migrated from SQLite) | ✅ DONE |
| Vector Store | ChromaDB (local, admin-managed) — cloud migration needed for production | ✅ LOCAL DONE |
| Auth | JWT — FastAPI issues tokens, Next.js stores in localStorage (httpOnly cookie post-MVP) | ✅ DONE |
| LLM | OpenAI GPT-4o (existing) | ✅ DONE |
| TTS | OpenAI TTS tts-1 (existing) | ✅ DONE |
| Deployment | Vercel (Next.js) + Railway (FastAPI + PostgreSQL) | ⬜ NOT STARTED |

---

## FRONTEND STACK DECISIONS (LOCKED)
- **Framework:** Next.js 14 with App Router
- **Styling:** Tailwind CSS only — NO shadcn/ui
- **HTTP calls:** Native `fetch` — NO axios
- **State:** React `useState` — NO Redux
- **Auth token storage:** localStorage for now — httpOnly cookie when deployed
- **Folder:** `RAG_API_businessgpt/blugo-frontend/`

---

## SUBSCRIPTION PLANS (stored now, enforced post-MVP)

| Feature | Free | Gold | Platinum |
|---|---|---|---|
| Chat messages/month | 50 | 500 | Unlimited |
| Voice response | No | Yes | Yes |
| Chat threads | 3 | 20 | Unlimited |
| Price | ₹0 | ₹4,999/mo | ₹14,999/mo |

---

## MVP PHASES

---

### PHASE 1 — JWT Auth Backend (FastAPI) ✅ COMPLETE

**What was built:**
- [x] `api/auth.py` — bcrypt password hashing + JWT create/decode
- [x] `users` table in PostgreSQL: `id, name, email, phone, hashed_password, created_at`
- [x] `POST /signup` — register user, hash password, return JWT token
- [x] `POST /login` — verify password, return JWT token
- [x] `GET /me` — protected route, returns user info from token
- [x] `get_current_user` dependency (FastAPI `Depends()`) — reusable auth guard
- [x] `api/db_utils.py` — fully migrated from SQLite to PostgreSQL (psycopg2)
- [x] `api/pydantic_model.py` — added SignupRequest, LoginRequest, TokenResponse
- [x] `api/requirement.txt` — added psycopg2-binary, python-jose[cryptography], passlib[bcrypt]

**Key implementation details:**
- Passwords hashed with bcrypt (one-way, salted) — never stored plain
- JWT token: `{"sub": user_email, "exp": 24hrs}` signed with SECRET_KEY using HS256
- Same error message for wrong email OR wrong password (prevents user enumeration attack)
- `RETURNING *` used in INSERT queries (PostgreSQL-specific)
- `load_dotenv()` added to db_utils.py

**Environment variables needed in .env:**
```
DATABASE_URL=postgresql://postgres:YOURPASSWORD@localhost:5432/blugo_db
SECRET_KEY=any-long-random-string
OPENAI_API_KEY=...existing...
LANGCHAIN_API_KEY=...existing...
LANGCHAIN_TRACING_V2=true
LANGCHAIN_PROJECT=RAG_API_PRODUCTION
```

**To run backend locally:**
```bash
cd /c/RAG_API_businessgpt/api
/c/RAG_API_businessgpt/myenv/Scripts/python.exe -m uvicorn main:app --reload
```

---

### PHASE 2 — Per-User Chat Threads (FastAPI) ✅ COMPLETE

**What was built:**
- [x] `threads` table: `id, user_id (FK→users), title, created_at`
- [x] `POST /threads` — create new thread (JWT protected)
- [x] `GET /threads` — list user's threads (JWT protected)
- [x] `DELETE /threads/{id}` — delete thread, ownership enforced (JWT protected)
- [x] `PATCH /threads/{id}/title` — rename thread (JWT protected)
- [x] `/chat` updated to accept `thread_id` — uses it as session_id for history scoping
- [x] Backward compatible — old session_id still works (Streamlit not broken)
- [x] `get_thread_by_id` — ownership check so user A cannot access user B's threads

---

### PHASE 3 — Next.js Frontend ✅ COMPLETE

**What was built:**
- [x] Full Next.js 14 App Router project at `blugo-frontend/`
- [x] Design system locked: blue-600 primary, Inter font, corporate/premium tone
- [x] Rahul Jain's `rj_sir.png` used in authority section

**Pages:**

| Route | Description | Status |
|---|---|---|
| `/` | Landing page (7 sections) | ✅ |
| `/login` | Login form → wired to real FastAPI `/login` | ✅ |
| `/signup` | Signup form → wired to real FastAPI `/signup` | ✅ |
| `/plans` | Free / Gold / Platinum plan cards (Free is active) | ✅ |
| `/chat` | Full chat UI with sidebar, threads, real API calls | ✅ |

**Landing page sections:**
- [x] Navbar (scroll-aware shadow, auth buttons)
- [x] Hero (headline, stats grid, CTAs)
- [x] What is BLUgo
- [x] Why BLUgo (4 value prop cards)
- [x] How It Works (3 steps)
- [x] Testimonials + trust stats bar
- [x] Rahul Jain authority section (with rj_sir.png)
- [x] CTA section
- [x] Footer

**Chat page features:**
- [x] Dark sidebar (gray-900) — thread list, new chat button, user info
- [x] Thread CRUD wired to real backend API
- [x] Auto-title thread from first message
- [x] Empty state with 4 suggested business prompts
- [x] Animated loading dots while waiting for response
- [x] Message bubbles (user right/blue, BLUgo left/gray)
- [x] Auto-scroll to latest message
- [x] Auto-resize textarea input
- [x] Sidebar toggle button
- [x] If backend is down — shows clear error in chat (not silent fail)

**Auth wiring:**
- [x] Real JWT from FastAPI stored in localStorage (`blugo_token`)
- [x] Wrong password correctly rejected (was a bug — now fixed)
- [x] All API calls send `Authorization: Bearer <token>` header
- [x] Logout clears both token and user from localStorage

**To run frontend:**
```bash
cd /c/RAG_API_businessgpt/blugo-frontend
npm run dev
# Opens at http://localhost:3000
```

---

## KNOWN ISSUES / NEXT TASKS

### Issue 1 — ChromaDB must be local for chat to work
The `/chat` endpoint uses ChromaDB to retrieve relevant knowledge before answering.
ChromaDB is currently stored locally on disk (in `api/chroma_db/` or similar).
- **For local dev:** Works if the chroma_db folder is present with indexed documents
- **For production (Railway):** ChromaDB needs to be either:
  - Option A: Chroma Cloud (managed cloud vector store) — recommended
  - Option B: Self-hosted ChromaDB server on Railway as a separate service
  - Option C: Replace with Pinecone or Supabase pgvector
- **Decision needed:** Confirm which cloud vector store to use before deploying

### Issue 2 — Chat history not loaded on page refresh
Messages are in React local state only. If user refreshes the page, chat history disappears.
- **Fix:** Add `GET /chat-history/{thread_id}` endpoint to backend, load messages on thread select
- **Priority:** Medium — users lose context on refresh

### Issue 3 — httpOnly cookie (post-MVP)
JWT is in localStorage (vulnerable to XSS in theory). For production security:
- Add a Next.js API route (`/api/auth/login`) that sets httpOnly cookie
- This route proxies the FastAPI call and sets the cookie server-side
- **Priority:** Before public launch

### Issue 4 — Voice response toggle
Backend TTS is ready (`enable_audio=true` in `/chat` request).
Frontend voice toggle not built yet on chat page.
- **Fix:** Add a microphone/speaker icon button in chat input bar
- **Priority:** Medium

---

## FOLDER STRUCTURE (current)

```
RAG_API_businessgpt/
├── api/                        ← FastAPI backend
│   ├── main.py                 ← all endpoints
│   ├── auth.py                 ← JWT + bcrypt
│   ├── db_utils.py             ← PostgreSQL + all table functions
│   ├── langchain_utils.py      ← RAG chain
│   ├── chroma_utils.py         ← ChromaDB vector store
│   ├── pydantic_model.py       ← all request/response models
│   └── requirement.txt
│
└── blugo-frontend/             ← Next.js frontend
    ├── app/
    │   ├── page.tsx            ← Landing page
    │   ├── login/page.tsx
    │   ├── signup/page.tsx
    │   ├── plans/page.tsx
    │   └── chat/page.tsx
    ├── components/             ← All landing page sections
    ├── lib/
    │   ├── api.ts              ← All FastAPI fetch wrappers
    │   └── auth.ts             ← JWT storage + real login/signup
    └── public/
        └── rj_sir.png
```

---

## DATABASE

**Engine:** PostgreSQL (local: pgAdmin, production: Railway)
**Driver:** psycopg2-binary
**Local DB name:** blugo_db

**Tables:**
- `users` — identity + JWT auth
- `threads` — per-user conversation threads (FK → users)
- `application_logs` — chat history (scoped by thread_id as session_id)
- `document_store` — uploaded docs registry
- `feedback_logs` — user feedback
- `user_logins` — login event audit log
- `allowed_users` — legacy (kept, harmless)

---

## CURRENT STATUS

- [x] FastAPI RAG chat backend
- [x] ChromaDB vector store (admin-managed, local)
- [x] OpenAI GPT-4o + TTS voice response
- [x] PostgreSQL database
- [x] JWT Auth backend (signup, login, /me)
- [x] Per-user chat threads (backend)
- [x] Next.js Frontend — ALL PAGES BUILT AND WIRED
- [ ] ChromaDB cloud migration (needed for production)
- [ ] Chat history persistence on refresh
- [ ] Voice toggle on chat page
- [ ] httpOnly cookie (before public launch)
- [ ] Production deployment (Vercel + Railway)

---

## POST-MVP

- Stripe payment integration
- Plan-based feature enforcement (message limits, thread limits)
- Admin panel for knowledge base management
- CRAG (Corrective RAG) architecture upgrade
- Production deployment (Vercel + Railway)
- Mobile app (post-MVP)
