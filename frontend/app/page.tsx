
"use client";

import { useEffect, useRef, useState } from "react";

type Source = {
  file?: string;
  page?: string;
  score?: number;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I'm your ASTU Study Assistant. Ask me anything about your uploaded lecture notes.",
    },
  ]);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();

    const text = question.trim();

    if (!text || loading) return;

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    setQuestion("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      { id: userId, role: "user", content: text },
      {
        id: assistantId,
        role: "assistant",
        content: "Thinking...",
      },
    ]);

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: text }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();

      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content: data.answer,
                sources: data.sources ?? [],
              }
            : message
        )
      );
    } catch (error) {
      console.error(error);

      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content:
                  "I couldn't connect to the study assistant. Please check that the backend is running and try again.",
              }
            : message
        )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">A</div>
          <div>
            <h2>ASTU Assistant</h2>
            <span>Academic Study Companion</span>
          </div>
        </div>

        <button
          className="new-chat"
          onClick={() =>
            setMessages([
              {
                id: crypto.randomUUID(),
                role: "assistant",
                content:
                  "New conversation started. What would you like to study?",
              },
            ])
          }
        >
          <span>＋</span> New conversation
        </button>

        <div className="sidebar-section">
          <p className="section-label">YOUR WORKSPACE</p>

          <div className="sidebar-item active">
            <span>▤</span>
            Lecture assistant
          </div>

          <div className="sidebar-item">
            <span>▧</span>
            Study materials
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="status-dot" />
          <div>
            <strong>System status</strong>
            <p>Ready to help you study</p>
          </div>
        </div>
      </aside>

      <section className="chat-panel">
        <header className="topbar">
          <div>
            <h1>Lecture Assistant</h1>
            <p>Ask questions from your Civil Engineering notes</p>
          </div>

          <div className="connection-status">
            <span className="status-dot" />
            Online
          </div>
        </header>

        <div className="conversation">
          <div className="messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message-row ${message.role}`}
              >
                {message.role === "assistant" && (
                  <div className="avatar">A</div>
                )}

                <div className="message-content">
                  <span className="message-label">
                    {message.role === "user" ? "YOU" : "STUDY ASSISTANT"}
                  </span>

                  <div className="message-bubble">
                    {message.content}
                  </div>

                  {message.sources && message.sources.length > 0 && (
                    <div className="sources">
                      <span className="source-heading">
                        📄 Sources from your notes
                      </span>

                      {message.sources.map((source, index) => (
                        <div
                          className="source-item"
                          key={`${source.file}-${source.page}-${index}`}
                        >
                          <span>PDF</span>
                          <div>
                            <strong>{source.file ?? "Lecture notes"}</strong>
                            <small>
                              Page {source.page ?? "Unknown"}
                            </small>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div ref={bottomRef} />
          </div>
        </div>

        <div className="input-area">
          <form onSubmit={sendMessage} className="message-form">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(e);
                }
              }}
              placeholder="Ask something about your lecture notes..."
              rows={1}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              aria-label="Send message"
            >
              ↑
            </button>
          </form>

          <p className="disclaimer">
            Answers are generated using your study materials. Always verify
            important information with your lecture notes.
          </p>
        </div>
      </section>
    </main>
  );
}
