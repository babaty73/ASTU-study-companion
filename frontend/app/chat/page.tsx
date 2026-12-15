"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Message = {
  id?: string;
  role: "user" | "assistant";
  content: string;
};
type Conversation = { id: string; title: string };
type DocumentItem = {
  id: string;
  filename: string;
  status: string;
  page_count?: number;
};
type Theme = "light" | "dark";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

async function readJson(response: Response) {
  return response.json().catch(() => ({}));
}

function MenuIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
}
function SunIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>;
}
function MoonIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.6 8.6 0 1 0 20.2 15.2Z" /></svg>;
}
function PaperclipIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21.4 11.1-8.9 8.8a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5" /></svg>;
}
function SendIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>;
}
function FileIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></svg>;
}
function SparkleIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" /></svg>;
}
function BookIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v14" /><path d="M3 18V5a1 1 0 0 1 1-1h4a4 4 0 0 1 4 4 4 4 0 0 1 4-4h4a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-4a4 4 0 0 0-4 2 4 4 0 0 0-4-2H4a1 1 0 0 1-1-1Z" /></svg>;
}
function QuizIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2" /></svg>;
}
function SummaryIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>;
}
function PlusIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
}
function CloseIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12" /></svg>;
}
function SignOutIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>;
}
function StatusIcon({ error }: { error: boolean }) {
  return error
    ? <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3h.01" /></svg>
    : <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></svg>;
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
  const [theme, setTheme] = useState<Theme>("light");
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("astu-theme");
    const preferred: Theme = stored === "dark" || stored === "light"
      ? stored
      : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = preferred;
    setTheme(preferred);
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("astu-theme", theme);
  }, [theme, themeReady]);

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
    const safeConversations = Array.isArray(conversationData) ? conversationData : [];
    const safeDocuments = Array.isArray(documentData) ? documentData : [];
    setConversations(safeConversations);
    setDocuments(safeDocuments);
    return { conversations: safeConversations as Conversation[], documents: safeDocuments as DocumentItem[] };
  }, []);

  const openConversation = useCallback(async (id: string) => {
    setError("");
    try {
      const response = await fetch("/api/conversations/" + encodeURIComponent(id), {
        cache: "no-store",
      });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(payload.detail || "Could not open this conversation.");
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
      if (window.matchMedia("(max-width: 760px)").matches) setSidebarOpen(false);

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
          ? loaded.conversations.some((item) => item.id === requestedId)
          : false;
        const selectedId = requestedExists ? requestedId : loaded.conversations[0]?.id;

        if (selectedId) {
          const response = await fetch(
            "/api/conversations/" + encodeURIComponent(selectedId),
            { cache: "no-store" },
          );
          const payload = await readJson(response);
          if (!response.ok) throw new Error(payload.detail || "Could not restore your last conversation.");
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
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load your workspace.");
      } finally {
        if (!cancelled) setInitializing(false);
      }
    }

    void initialize();
    return () => { cancelled = true; };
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
    if (!question || busy || initializing) return;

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
      if (!response.ok) throw new Error(payload.detail || "Your message could not be processed.");

      setActiveConversation(payload.conversation_id);
      router.replace("/chat?conversation=" + encodeURIComponent(payload.conversation_id), { scroll: false });
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: payload.answer || "I couldn't generate a response.",
        },
      ]);
      await refreshLists();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send your message.");
    } finally {
      setBusy(false);
    }
  }

  function handleComposerKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function uploadDocument(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please choose a valid PDF file.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("This upload route supports PDFs up to 4 MiB. Choose a smaller PDF for now.");
      event.target.value = "";
      return;
    }

    const form = new FormData();
    form.append("file", file);
    setError("");
    setNotice("");
    setUploading(true);

    try {
      const response = await fetch("/api/documents", { method: "POST", body: form });
      const payload = await readJson(response);
      if (!response.ok) {
        throw new Error((payload.detail || "Upload failed.") + " (HTTP " + response.status + ")");
      }
      await refreshLists();
      setNotice(file.name + " is ready. You can ask questions about it now.");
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
      const response = await fetch("/api/documents/" + encodeURIComponent(id), { method: "DELETE" });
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
      const response = await fetch("/api/conversations/" + encodeURIComponent(id), { method: "DELETE" });
      const payload = await readJson(response);
      if (!response.ok) throw new Error(payload.detail || "Could not delete this conversation.");
      if (activeConversation === id) startNewConversation();
      await refreshLists();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this conversation.");
    }
  }

  return (
    <main className={"workspace " + (sidebarOpen ? "sidebar-open" : "sidebar-closed")}>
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
          <div className="brand-copy"><b>ASTU Study</b><small>YOUR PERSONAL STUDY SPACE</small></div>
          <button type="button" className="sidebar-close" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)}><CloseIcon /></button>
        </div>

        <button className="new-chat" onClick={startNewConversation}>
          <span className="new-chat-plus"><PlusIcon /></span> New conversation
        </button>

        <div className="sidebar-section-title"><span>YOUR HISTORY</span><span>{conversations.length}</span></div>
        <div className="side-list">
          {conversations.map((conversation) => (
            <div className="conversation-row" key={conversation.id}>
              <button
                className={activeConversation === conversation.id ? "side-item active" : "side-item"}
                onClick={() => void openConversation(conversation.id)}
                title={conversation.title}
              >
                <span className="conversation-dot" />
                <span className="conversation-title">{conversation.title}</span>
              </button>
              <button
                className="mini-delete"
                onClick={() => void removeConversation(conversation.id)}
                aria-label={"Delete " + conversation.title}
                title="Delete conversation"
              ><CloseIcon /></button>
            </div>
          ))}
          {conversations.length === 0 && <p className="empty-side">Your conversations will appear here.</p>}
        </div>

        <div className="documents">
          <div className="sidebar-section-title"><span>YOUR DOCUMENTS</span><span>{documents.length}</span></div>
          {documents.map((document) => (
            <div className="doc-row" key={document.id}>
              <span className="doc-icon"><FileIcon /></span>
              <span className="doc-name">
                {document.filename}
                <small>{document.status}{document.page_count ? " · " + document.page_count + " pages" : ""}</small>
              </span>
              <button
                className="mini-delete"
                onClick={() => void removeDocument(document.id)}
                aria-label={"Delete " + document.filename}
                title="Delete document"
              ><CloseIcon /></button>
            </div>
          ))}
          {documents.length === 0 && <p className="empty-side">Attach a lecture PDF in the message box to get started.</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-note"><span className="privacy-dot" /> Your files and chats are private</div>
          <button className="logout" onClick={() => void logout()}>
            <SignOutIcon /> Sign out
          </button>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="header-left">
            <button type="button" className="icon-button menu-toggle" aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)}>
              <MenuIcon />
            </button>
            <div className="heading-copy">
              <b>Study assistant</b>
              <p>Your private learning workspace</p>
            </div>
          </div>
          <div className="topbar-actions">
            <span className="secure"><span /> Private workspace</span>
            <button
              type="button"
              className="icon-button theme-toggle"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </header>

        <div className="messages" aria-live="polite">
          {initializing ? (
            <div className="welcome"><div className="loading-mark">A</div><p className="muted">Preparing your study space…</p></div>
          ) : messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-kicker"><span /> ASTU STUDY COMPANION</div>
              <div className="hero-icon"><SparkleIcon /></div>
              <h1>What are you studying today?</h1>
              <p className="welcome-description">Your lecture notes, explained clearly. Ask questions, explore difficult topics, or turn your materials into practice.</p>
              <div className="suggestions">
                <button onClick={() => setDraft("Explain the key concepts in my uploaded notes.")}>
                  <span className="suggestion-symbol"><BookIcon /></span><span><b>Explain my notes</b><small>Break down difficult concepts</small></span>
                </button>
                <button onClick={() => setDraft("Create a 5-question practice quiz from my documents.")}>
                  <span className="suggestion-symbol"><QuizIcon /></span><span><b>Build a practice quiz</b><small>Test what you have learned</small></span>
                </button>
                <button onClick={() => setDraft("Summarize my uploaded documents.")}>
                  <span className="suggestion-symbol"><SummaryIcon /></span><span><b>Summarize a chapter</b><small>Review the important ideas</small></span>
                </button>
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message, index) => (
                <article className={"message " + message.role} key={message.id || index}>
                  <div className={"avatar " + (message.role === "assistant" ? "assistant-avatar" : "user-avatar")}>
                    {message.role === "user" ? "You" : <SparkleIcon />}
                  </div>
                  <div className="bubble">
                    <div className="role-label">{message.role === "user" ? "You" : "ASTU Study Companion"}</div>
                    <p>{message.content}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
          {busy && <div className="thinking"><span className="thinking-dots"><i /><i /><i /></span> Reading your notes and preparing an answer…</div>}
        </div>

        {(error || notice) && (
          <div className={error ? "feedback feedback-error" : "feedback feedback-success"} role="status">
            <StatusIcon error={Boolean(error)} /><p>{error || notice}</p>
            <button type="button" aria-label="Dismiss message" onClick={() => { setError(""); setNotice(""); }}><CloseIcon /></button>
          </div>
        )}

        <form className="composer" onSubmit={sendMessage}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder="Message your study companion…"
            rows={2}
            disabled={initializing || busy}
            aria-label="Write a message"
          />
          <div className="composer-footer">
            <div className="composer-tools">
              <input
                ref={fileInput}
                className="visually-hidden"
                type="file"
                accept="application/pdf,.pdf"
                disabled={uploading || initializing}
                onChange={uploadDocument}
                aria-label="Choose a PDF to upload"
              />
              <button
                type="button"
                className="attach-button"
                disabled={uploading || initializing}
                onClick={() => fileInput.current?.click()}
                title="Attach a PDF"
              >
                <PaperclipIcon />
                <span>{uploading ? "Uploading PDF…" : "Attach PDF"}</span>
              </button>
              <span className="composer-hint">PDF · up to 4 MiB</span>
            </div>
            <div className="composer-submit">
              <span className="keyboard-hint">Enter to send · Shift + Enter for a new line</span>
              <button className="send-button" disabled={busy || initializing || !draft.trim() || uploading}>
                <span>Send</span><SendIcon />
              </button>
            </div>
          </div>
        </form>
        <div className="bottom-caption">AI can make mistakes. Check important information against your lecture materials.</div>
      </section>
    </main>
  );
}
