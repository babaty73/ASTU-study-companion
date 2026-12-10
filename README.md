# ASTU Study Companion v2

Private, account-based PDF study assistant. Each student owns their documents, chunks, conversations and messages. No shared seed library is configured.

## Stack
- Next.js App Router + TypeScript frontend (same-origin BFF routes)
- FastAPI + Python backend
- MongoDB Atlas for users, documents, chunks, conversations and messages
- LlamaIndex `SentenceSplitter` for chunking
- Google Gemini embeddings + Atlas Vector Search
- LangChain `create_agent` / LangGraph runtime with Gemini chat model
- Cloudinary private storage for original PDFs

## Important status
This is a source project scaffold with application flows and deployment configuration. It cannot be considered production-verified until you configure external credentials, create the Atlas vector index, run the documented tests, and verify Cloudinary's private delivery configuration. No API keys or database credentials are included.

## Prerequisites
- Python 3.11+
- Node.js 20+
- MongoDB Atlas cluster with Vector Search enabled
- Google AI API key with access to the selected embedding/chat models
- Cloudinary account

## Backend setup
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Fill every required value in .env
uvicorn app.main:app --reload --port 8000
```

Set up the Atlas vector index using `docs/ATLAS_VECTOR_INDEX.json`. The vector field is `embedding`, dimensions must match the embedding model output, and filter fields are `owner_id` and `document_id`. Verify the actual dimensions returned by your chosen embedding model before creating the index; do not assume dimensions from a model alias.

## Frontend setup
```bash
cd frontend
npm install
cp .env.example .env.local
# Set BACKEND_API_URL=http://localhost:8000
npm run dev
```

The browser only calls same-origin `/api/*` routes. The Next.js route handlers hold the JWT in an HttpOnly cookie and forward it to FastAPI. Never expose `JWT_SECRET`, MongoDB URI, Gemini key or Cloudinary secret as `NEXT_PUBLIC_*` variables.

## Deploy
- Render: deploy `backend/` as a Python web service; start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- Vercel: set root directory to `frontend`; configure `BACKEND_API_URL` to the Render backend URL.
- Set `FRONTEND_ORIGIN` in backend to the exact Vercel origin.

## Security model
- Every protected backend route requires a signed bearer token.
- User identity is read only from the validated JWT `sub`; clients cannot choose `owner_id`.
- Every document, chunk, conversation and message query is scoped by that authenticated user.
- PDF upload checks extension, MIME, magic bytes, size and parseability.
- Original files use Cloudinary `private` delivery type. Verify account-level delivery rules before production.
- Set a strong random `JWT_SECRET` (32+ random bytes). Use HTTPS in production.

## Features
- Email/password registration and login
- Persistent conversations and messages in MongoDB
- New conversation, conversation list, message history and delete conversation
- PDF upload, processing status, listing and deletion
- Per-user vector retrieval
- LangChain agent with document search, list documents, summary, explanation and quiz tools
- Source metadata in chat responses

## Limitations / follow-up hardening
- Email verification, password reset, refresh-token rotation, rate limiting, malware scanning and a dedicated background worker are not included in this first implementation.
- PDF ingestion currently runs synchronously in the upload request. This is acceptable only for small initial PDFs; move processing to a durable queue and separate Render worker before scaling.
- Cloudinary private asset retrieval must be tested with a real account. Do not change uploads to public delivery to make previews work.
- Configure Atlas index dimensions to the exact output size of the selected embedding model. Run `python scripts/check_embedding_dimension.py` after setting credentials.
- The app does not migrate the old shared `notes.pdf`; Option B means every student begins with an empty private library.

## Tests
```bash
cd backend
pytest
```
Run frontend checks with `cd frontend && npm run lint && npm run build`.
