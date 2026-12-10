# Architecture decisions

## Privacy model
Option B: there is no platform-wide lecture library. Every account starts with an empty document collection. Each document, chunk, conversation and message stores `owner_id`; protected queries always include the authenticated user's ID derived from the JWT.

## Persistent conversations
Messages are stored as separate MongoDB documents. Conversation records contain owner, title and timestamps. The frontend reloads history from the backend after refresh. The agent receives previous messages from the same owned conversation as context.

## Request path
Browser -> same-origin Next.js route handler -> FastAPI with bearer JWT -> authorization-scoped service -> MongoDB / Gemini / Cloudinary. The JWT is held in an HttpOnly cookie and never exposed to client JavaScript.

## Agent and RAG
LangChain `create_agent` runs on the LangGraph agent runtime. Gemini is the chat model. Agent tools call ordinary Python services. LlamaIndex `SentenceSplitter` chunks extracted PDF page text; Gemini embeddings are stored in Atlas and retrieved with `$vectorSearch` using mandatory owner filters.

## Storage
Cloudinary stores the original private PDF. MongoDB stores user/document metadata, chunk text and vectors, conversation metadata and messages. No PDF binary or vector index is stored on the Render filesystem.
