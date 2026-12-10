"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Source = { filename: string; page?: number };
type Message = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};
type Conversation = { id: string; title: string };
type DocumentItem = {
  id: string;
  filename: string;
  status: string;
  page_count?: number;
};

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

async function readJson(response: Response) {
  return response.json().catch(() => ({}));
}

export default function Chat() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [activeConversation, setActiveConversation] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshLists = useCallback(async () => {
    const [conversationResponse, documentResponse] = await Promise.all([
      fetch("/api/conversations", { cache: "no-store" }),
      fetch("/api/documents", { cache: "no-store" }),
    ]);

    if (!conversationResponse.ok) {
      const payload = await readJson(conversationResponse);
      throw new Error(payload.detail || "Could not load your conversations.");
    }
    if (!documentResponse.ok) {
      const payload = await readJson(documentResponse);
      throw new Error(payload.detail || "Could not load your documents.");
    }

    const [conversationData, documentData] = await Promise.all([
      readJson(conversationResponse),
      readJson(documentResponse),
    ]);
    setConversations(Array.isArray(conversationData) ? conversationData : []);
    setDocuments(Array.isArray(documentData) ? documentData : []);
    return {
      conversations: Array.isArray(conversationData) ? conversationData : [],
      documents: Array.isArray(documentData) ? documentData : [],
    };
  }, []);

  const openConversation = useCallback(async (id: string) => {
    setError("");
    try {
      const response = await fetch("/api/conversations/" + encodeURIComponent(id), {
        cache: "no-store",
      });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(payload.detail || "Could not open this conversation.");
      }
      setActiveConversation(id);
      setMessages(Array.isArray(payload.messages) ? payload.messages : []);
      router.replace("/chat?conversation=" + encodeURIComponent(id), { scroll: false });
      setSidebarOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open this conversation.");
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setInitializing(true);
      setError("");
      if (window.matchMedia("(max-width: 760px)").matches) {
        setSidebarOpen(false);
      }

      try {
        const me = await fetch("/api/auth/me", { cache: "no-store" });
        if (!me.ok) {
          router.replace("/login");
          return;
        }

        const loaded = await refreshLists();
        if (cancelled) return;

        const requestedId = new URLSearchParams(window.location.search).get("conversation");
        const requestedExists = requestedId
          ? loaded.conversations.some((item: Conversation) => item.id === requestedId)
          : false;
        const selectedId = requestedExists
          ? requestedId
          : loaded.conversations[0]?.id;

        if (selectedId) {
          const response = await fetch(
            "/api/conversations/" + encodeURIComponent(selectedId),
            { cache: "no-store" },
          );
          const payload = await readJson(response);
          if (!response.ok) {
            throw new Error(payload.detail || "Could not restore your last conversation.");
          }
          if (cancelled) return;
          setActiveConversation(selectedId);
          setMessages(Array.isArray(payload.messages) ? payload.messages : []);
          if (!requestedExists) {
            router.replace("/chat?conversation=" + encodeURIComponent(selectedId), { scroll: false });
          }
        } else {
          setActiveConversation("");
          setMessages([]);
          if (requestedId) router.replace("/chat", { scroll: false });
        }
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load your workspace.");
        }
      } finally {
        if (!cancelled) setInitializing(false);
      }
    }

    void initialize();
    return () => {
      cancelled = true;
    };
  }, [refreshLists, router]);

  function startNewConversation() {
    setActiveConversation("");
    setMessages([]);
    setDraft("");
    setError("");
    setNotice("");
    router.replace("/chat", { scroll: false });
    setSidebarOpen(false);
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;

    setDraft("");
    setError("");
    setNotice("");
    setMessages((current) => [...current, { role: "user", content: question }]);
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          conversation_id: activeConversation || null,
        }),
      });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(payload.detail || "Your message could not be processed.");
      }

      setActiveConversation(payload.conversation_id);
      router.replace(
        "/chat?conversation=" + encodeURIComponent(payload.conversation_id),
        { scroll: false },
      );
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: payload.answer || "I couldn't generate a response.",
          sources: payload.sources || [],
        },
      ]);
      await refreshLists();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send your message.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadDocument(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are supported.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("This upload currently supports PDFs up to 4 MiB. Larger files need the direct-upload flow.");
      event.target.value = "";
      return;
    }

    const form = new FormData();
    form.append("file", file);
    setError("");
    setNotice("");
    setUploading(true);

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        body: form,
      });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error(
          (payload.detail || "Upload failed.") + " (HTTP " + response.status + ")",
        );
      }
      await refreshLists();
      setNotice(file.name + " was uploaded and processed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload this PDF.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  async function removeDocument(id: string) {
    if (!window.confirm("Delete this PDF and its searchable chunks?")) return;
    setError("");
    try {
      const response = await fetch("/api/documents/" + encodeURIComponent(id), {
        method: "DELETE",
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(payload.detail || "Could not delete this document.");
      await refreshLists();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this document.");
    }
  }

  async function removeConversation(id: string) {
    if (!window.confirm("Delete this conversation and its messages?")) return;
    setError("");
    try {
      const response = await fetch("/api/conversations/" + encodeURIComponent(id), {
        method: "DELETE",
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(payload.detail || "Could not delete this conversation.");
      if (activeConversation === id) startNewConversation();
      await refreshLists();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this conversation.");
    }
  }

  return (
    <main className={"workspace" + (sidebarOpen ? " sidebar-open" : " sidebar-closed")}>
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className="sidebar" aria-label="Main navigation" aria-hidden={!sidebarOpen}>
        <div className="brand">
          <div className="brand-mark small">A</div>
          <div><b>ASTU Study</b><small>Companion</small></div>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >×</button>
        </div>

        <button className="new-chat" onClick={startNewConversation}>＋ New conversation</button>

        <h3>CONVERSATIONS</h3>
        <div className="side-list">
          {conversations.map((conversation) => (
            <div className="conversation-row" key={conversation.id}>
              <button
                className={activeConversation === conversation.id ? "side-item active" : "side-item"}
                onClick={() => void openConversation(conversation.id)}
                title={conversation.title}
              >
                {conversation.title}
              </button>
              <button
                className="mini-delete"
                onClick={() => void removeConversation(conversation.id)}
                aria-label={"Delete " + conversation.title}
                title="Delete conversation"
              >×</button>
            </div>
          ))}
          {conversations.length === 0 && <p className="tiny">Your saved conversations will appear here.</p>}
        </div>

        <div className="documents">
          <div className="section-row">
            <h3>MY DOCUMENTS</h3>
            <label className={"upload" + (uploading ? " disabled" : "")}>
              {uploading ? "…" : "＋"}
              <input
                ref={fileInput}
                type="file"
                accept="application/pdf,.pdf"
                disabled={uploading}
                onChange={uploadDocument}
                aria-label="Upload a PDF"
              />
            </label>
          </div>
          <p className="upload-hint">PDF only · up to 4 MiB per file</p>
          {documents.map((document) => (
            <div className="doc-row" key={document.id}>
              <span aria-hidden="true">▤</span>
              <span className="doc-name">
                {document.filename}
                <small>{document.status}{document.page_count ? " · " + document.page_count + " pages" : ""}</small>
              </span>
              <button
                className="mini-delete"
                onClick={() => void removeDocument(document.id)}
                aria-label={"Delete " + document.filename}
                title="Delete document"
              >×</button>
            </div>
          ))}
          {documents.length === 0 && <p className="tiny">Upload a PDF to start asking questions.</p>}
        </div>

        <button className="logout" onClick={() => void logout()}>↪ Sign out</button>
      </aside>

      <section className="main-panel">
        <header>
          <div className="header-left">
            <button
              type="button"
              className="menu-toggle"
              aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((open) => !open)}
            >
              <span /><span /><span />
            </button>
            <div>
              <b>Study assistant</b>
              <p className="muted">Your private learning workspace</p>
            </div>
          </div>
          <span className="secure">● Private account</span>
        </header>

        <div className="messages">
          {initializing ? (
            <div className="welcome"><p className="muted">Loading your study workspace…</p></div>
          ) : messages.length === 0 ? (
            <div className="welcome">
              <div className="hero-icon">✦</div>
              <h1>What are you studying today?</h1>
              <p className="muted">Upload your lecture PDFs, then ask questions, request explanations or generate practice quizzes.</p>
              <div className="suggestions">
                <button onClick={() => setDraft("Explain the key concepts in my uploaded notes.")}>Explain my notes</button>
                <button onClick={() => setDraft("Create a 5-question practice quiz from my documents.")}>Create a practice quiz</button>
                <button onClick={() => setDraft("Summarize my uploaded documents.")}>Summarize documents</button>
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <article className={"message " + message.role} key={message.id || index}>
                <div className="avatar">{message.role === "user" ? "You" : "✦"}</div>
                <div className="bubble">
                  <div className="role-label">{message.role === "user" ? "You" : "Study Companion"}</div>
                  <p>{message.content}</p>
                  {!!message.sources?.length && (
                    <div className="sources">
                      <b>Sources</b>
                      {message.sources.map((source, sourceIndex) => (
                        <span key={sourceIndex}>
                          {source.filename}{source.page ? " · page " + source.page : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
          {busy && <div className="thinking">Study Companion is thinking…</div>}
        </div>

        {(error || notice) && (
          <p className={error ? "error inline-error" : "notice inline-error"} role="status">
            {error || notice}
          </p>
        )}

        <form className="composer" onSubmit={sendMessage}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask about your lecture notes…"
            rows={2}
            disabled={initializing || busy}
          />
          <div className="composer-foot">
            <span>Answers are grounded in your own uploaded documents.</span>
            <button disabled={busy || initializing || !draft.trim()}>Send ↑</button>
          </div>
        </form>
      </section>
    </main>
  );
}
