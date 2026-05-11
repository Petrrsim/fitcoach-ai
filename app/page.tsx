"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Role = "user" | "coach";

interface Message {
  id: string;
  role: Role;
  text: string;
  ts: number;
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "fitness-coach-session";
  let id = localStorage.getItem(key);
  if (!id) {
    id = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

function TypingIndicator() {
  return (
    <div className="msg-enter flex items-end gap-3 px-4 py-3">
      <CoachAvatar />
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "2px 12px 12px 12px",
          padding: "12px 16px",
        }}
        className="flex items-center gap-1.5"
      >
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

function CoachAvatar() {
  return (
    <div
      style={{
        width: 34,
        height: 34,
        flexShrink: 0,
        background: "var(--accent-dim, rgba(212,255,71,.1))",
        border: "1px solid var(--accent)",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2C8.69 2 6 4.69 6 8c0 2.17 1.1 4.08 2.76 5.22L8 20h8l-.76-6.78A6 6 0 0 0 18 8c0-3.31-2.69-6-6-6z"
          fill="var(--accent)"
          opacity="0.9"
        />
      </svg>
    </div>
  );
}

function ChatMessage({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";

  if (isUser) {
    return (
      <div className="msg-enter flex justify-end px-4 py-2">
        <div
          style={{
            maxWidth: "72%",
            background: "var(--surface-2, #1c1c1c)",
            border: "1px solid var(--border-bright, #383838)",
            borderRadius: "12px 2px 12px 12px",
            padding: "11px 16px",
            fontSize: "0.92rem",
            lineHeight: "1.65",
            color: "var(--text)",
          }}
        >
          {msg.text}
        </div>
      </div>
    );
  }

  return (
    <div className="msg-enter flex items-start gap-3 px-4 py-2">
      <CoachAvatar />
      <div
        style={{
          maxWidth: "76%",
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "2px 12px 12px 12px",
          padding: "13px 18px",
          fontSize: "0.9rem",
          color: "var(--text-dim, #aaa)",
        }}
        className="coach-md"
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
      </div>
    </div>
  );
}

const WELCOME: Message = {
  id: "welcome",
  role: "coach",
  text: `Hey, I'm **Alex** — your personal fitness coach.

Tell me about yourself: your fitness level, goals, available equipment, and how much time you have. I'll build a plan that actually fits your life.

*What are you working towards?*`,
  ts: Date.now(),
};

export default function Page() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState("ssr");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const autoResize = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 140) + "px";
  };

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      ts: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, sessionId }),
      });

      const data = await res.json();
      const coachMsg: Message = {
        id: `c-${Date.now()}`,
        role: "coach",
        text: data.output || "Something went wrong — please try again.",
        ts: Date.now(),
      };
      setMessages((prev) => [...prev, coachMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "coach",
          text: "Connection issue — please check your network and try again.",
          ts: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  }, [input, loading, sessionId]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div
      style={{ background: "var(--bg)", display: "flex", flexDirection: "column", height: "100dvh" }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: "1px solid var(--border)",
          background: "var(--bg)",
          padding: "0 24px",
          height: 58,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Logo mark */}
          <div
            style={{
              width: 28,
              height: 28,
              background: "var(--accent)",
              clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          />
          <span
            style={{
              fontFamily: "var(--font-display), sans-serif",
              fontWeight: 700,
              fontSize: "1.35rem",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--text)",
            }}
          >
            Fitness Coach
          </span>
          <span
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: "0.65rem",
              color: "var(--accent)",
              background: "var(--accent-dim)",
              border: "1px solid rgba(212,255,71,.25)",
              borderRadius: "3px",
              padding: "2px 7px",
              letterSpacing: "0.04em",
            }}
          >
            ALEX
          </span>
        </div>

        {/* Session badge */}
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: "0.6rem",
            color: "var(--text-muted)",
            letterSpacing: "0.03em",
          }}
        >
          {sessionId !== "ssr" ? `SESSION ${sessionId.slice(-8).toUpperCase()}` : ""}
        </span>
      </header>

      {/* Messages */}
      <main
        style={{
          flex: 1,
          overflowY: "auto",
          paddingTop: 16,
          paddingBottom: 8,
        }}
      >
        {messages.map((msg) => (
          <ChatMessage key={msg.id} msg={msg} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </main>

      {/* Input */}
      <div
        style={{
          borderTop: "1px solid var(--border)",
          background: "var(--bg)",
          padding: "12px 16px 16px",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
            background: "var(--surface)",
            border: "1px solid var(--border-bright)",
            borderRadius: "10px",
            padding: "10px 12px",
            transition: "border-color 0.15s",
          }}
          onFocusCapture={(e) => {
            (e.currentTarget as HTMLDivElement).style.borderColor =
              "rgba(212,255,71,0.4)";
          }}
          onBlurCapture={(e) => {
            (e.currentTarget as HTMLDivElement).style.borderColor =
              "var(--border-bright)";
          }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              autoResize();
            }}
            onKeyDown={onKeyDown}
            placeholder="Tell Alex what you need..."
            rows={1}
            disabled={loading}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              resize: "none",
              color: "var(--text)",
              fontSize: "0.9rem",
              lineHeight: "1.6",
              fontFamily: "var(--font-body), system-ui, sans-serif",
              overflowY: "auto",
              maxHeight: 140,
            }}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: "8px",
              background: input.trim() && !loading ? "var(--accent)" : "var(--surface-2)",
              border: "none",
              cursor: input.trim() && !loading ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background 0.15s, transform 0.1s",
              transform: "translateY(0)",
            }}
            onMouseDown={(e) => {
              if (input.trim() && !loading)
                (e.currentTarget as HTMLButtonElement).style.transform =
                  "translateY(1px)";
            }}
            onMouseUp={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
            }}
            aria-label="Send"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M22 2L11 13"
                stroke={input.trim() && !loading ? "#0b0b0b" : "var(--text-muted)"}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M22 2L15 22L11 13L2 9L22 2Z"
                stroke={input.trim() && !loading ? "#0b0b0b" : "var(--text-muted)"}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <p
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: "0.6rem",
            color: "var(--text-muted)",
            textAlign: "center",
            marginTop: 8,
            letterSpacing: "0.03em",
          }}
        >
          ENTER to send · SHIFT+ENTER for new line
        </p>
      </div>
    </div>
  );
}
