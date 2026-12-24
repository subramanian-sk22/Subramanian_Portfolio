"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Copy,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { ASSISTANT_IDENTITY } from "@/data/portfolio-kb";
import { generateLocalResponse } from "@/lib/assistant/local-engine";
import {
  assistantResponseSchema,
  filterVerifiedSources,
  streamEventSchema,
  type AssistantMeta,
  type AssistantResponse,
  type ChatIntent,
  type HistoryMessage,
  type ResponseSource,
} from "@/lib/assistant/schema";
import { buildSuggestions } from "@/lib/assistant/suggestions";
import ChatMarkdown from "./ChatMarkdown";
import { Modal, Orb } from "./common";

type Recognition = {
  start: () => void;
  abort: () => void;
  lang: string;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
};

type VoiceWindow = Window & {
  webkitSpeechRecognition?: new () => Recognition;
  SpeechRecognition?: new () => Recognition;
};

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  intent?: ChatIntent;
  isRelevant?: boolean;
  suggestions?: string[];
  sources?: ResponseSource[];
  entity?: string;
  mode?: AssistantMeta["mode"];
  language?: "en" | "ta";
  streaming?: boolean;
  error?: boolean;
}

function formatModeLabel(mode?: AssistantMeta["mode"]): string {
  switch (mode) {
    case "ai":
      return "AI Mode";
    case "hybrid-ai":
      return "Hybrid · AI";
    case "hybrid-local":
      return "Hybrid · Local";
    case "local":
      return "Local Mode";
    case "fallback":
      return "Local Fallback";
    default:
      return "Hybrid · Ready";
  }
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*`#_~>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function validateClientResponse(
  raw: unknown,
  question: string,
  askedQuestions: string[],
  history: HistoryMessage[],
): AssistantResponse {
  const parsed = assistantResponseSchema.safeParse(raw);
  if (parsed.success) {
    const safeSources = filterVerifiedSources(parsed.data.sources);
    const uniqueSuggestions = buildSuggestions({
      aiSuggestions: parsed.data.suggestions,
      intent: parsed.data.intent,
      entityId: parsed.data.meta?.entity,
      currentQuestion: question,
      answerText: parsed.data.answer,
      askedQuestions,
      language: parsed.data.meta?.language || "en",
    });
    return {
      ...parsed.data,
      suggestions: uniqueSuggestions,
      sources: safeSources,
    };
  }

  // Fallback safely if server payload is malformed or incomplete
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const localFallback = generateLocalResponse({
    question,
    history,
    askedQuestions,
    modeLabel: "fallback",
    fallbackUsed: true,
  });

  if (obj && typeof obj.answer === "string" && obj.answer.trim()) {
    const lang =
      obj.meta &&
      typeof obj.meta === "object" &&
      (obj.meta as Record<string, unknown>).language === "ta"
        ? "ta"
        : localFallback.meta?.language || "en";
    const intent = localFallback.intent;
    return {
      answer: obj.answer.trim().slice(0, 3200),
      intent,
      isRelevant:
        typeof obj.isRelevant === "boolean"
          ? obj.isRelevant
          : localFallback.isRelevant,
      suggestions: buildSuggestions({
        aiSuggestions: obj.suggestions,
        intent,
        entityId: localFallback.meta?.entity,
        currentQuestion: question,
        answerText: obj.answer,
        askedQuestions,
        language: lang,
      }),
      sources: filterVerifiedSources(obj.sources, localFallback.sources),
      meta: {
        mode: "fallback",
        language: lang,
        ...(localFallback.meta?.entity
          ? { entity: localFallback.meta.entity }
          : {}),
        fallbackUsed: true,
      },
    };
  }

  return localFallback;
}

export default function Assistant({ close }: { close: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<AssistantMeta["mode"] | undefined>(undefined);
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const speechRef = useRef<Recognition | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const requestSeqRef = useRef(0);
  const stickToBottomRef = useRef(true);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const w = window as VoiceWindow;
    setCanListen(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    setCanSpeak("speechSynthesis" in window);
    return () => {
      speechRef.current?.abort();
      window.speechSynthesis?.cancel();
      controllerRef.current?.abort();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = wrapRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
    stickToBottomRef.current = true;
    setShowScrollBtn(false);
  }, []);

  useEffect(() => {
    if (messages.length && stickToBottomRef.current) {
      scrollToBottom(false);
    }
  }, [messages, scrollToBottom]);

  function handleScroll() {
    const el = wrapRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < 72;
    stickToBottomRef.current = nearBottom;
    setShowScrollBtn(!nearBottom && messages.length > 0);
  }

  function nextId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  const sendMessage = useCallback(
    async (rawQuestion: string, opts?: { regenerate?: boolean }) => {
      const text = rawQuestion.trim().slice(0, 500);
      if (!text || inFlightRef.current) return;

      inFlightRef.current = true;
      const reqSeq = ++requestSeqRef.current;
      stickToBottomRef.current = true;
      setShowScrollBtn(false);
      setQuery("");
      setNotice("");
      setBusy(true);

      const snapshot = messagesRef.current;
      let baseMessages: ChatMessage[];
      if (opts?.regenerate && snapshot.length >= 2) {
        const lastIdx = snapshot.length - 1;
        baseMessages =
          snapshot[lastIdx].role === "assistant"
            ? snapshot.slice(0, lastIdx)
            : snapshot;
      } else {
        baseMessages = [
          ...snapshot,
          { id: nextId("u"), role: "user", content: text },
        ];
      }

      const historyPayload: HistoryMessage[] = baseMessages
        .slice(-12)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 1000),
          ...(m.entity ? { entity: m.entity } : {}),
        }));

      const askedQuestions = baseMessages
        .filter((m) => m.role === "user")
        .map((m) => m.content);

      const replyId = nextId("a");
      const placeholder: ChatMessage = {
        id: replyId,
        role: "assistant",
        content: "",
        streaming: true,
      };
      setMessages([...baseMessages, placeholder]);

      const ctrl = (controllerRef.current = new AbortController());

      const applyCompleted = (finalResponse: AssistantResponse) => {
        if (requestSeqRef.current !== reqSeq) return;
        const resolvedMode = finalResponse.meta?.mode || "hybrid-local";
        setMode(resolvedMode);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === replyId
              ? {
                  ...m,
                  content: finalResponse.answer,
                  intent: finalResponse.intent,
                  isRelevant: finalResponse.isRelevant,
                  suggestions: finalResponse.suggestions,
                  sources: finalResponse.sources,
                  entity: finalResponse.meta?.entity,
                  mode: resolvedMode,
                  language: finalResponse.meta?.language || "en",
                  streaming: false,
                  error: finalResponse.intent === "rate_limited",
                }
              : m,
          ),
        );
      };

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: text,
            history: historyPayload.slice(0, -1),
            askedQuestions: askedQuestions.slice(0, -1),
            stream: true,
          }),
          signal: ctrl.signal,
        });

        const contentType = (
          response.headers.get("content-type") || ""
        ).toLowerCase();

        // Rate limit handling (429) — display polite notice without hammering server
        if (response.status === 429) {
          let payload: unknown = null;
          try {
            payload = await response.json();
          } catch {}
          const rateResp = validateClientResponse(
            payload,
            text,
            askedQuestions.slice(0, -1),
            historyPayload.slice(0, -1),
          );
          rateResp.intent = "rate_limited";
          if (!payload) {
            rateResp.answer =
              "You're sending questions a little too quickly. Please wait a moment and try again.";
          }
          setNotice("Rate limit reached. Please wait a moment.");
          applyCompleted(rateResp);
          return;
        }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        // Non-streaming JSON response support
        if (contentType.includes("application/json") || !response.body) {
          const rawJson = await response.json();
          const validated = validateClientResponse(
            rawJson,
            text,
            askedQuestions.slice(0, -1),
            historyPayload.slice(0, -1),
          );
          applyCompleted(validated);
          return;
        }

        // Streaming NDJSON response handling
        if (contentType.includes("application/x-ndjson")) {
          const reader = response.body
            .pipeThrough(new TextDecoderStream())
            .getReader();
          let buffer = "";
          let accumulated = "";
          let receivedDone = false;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (requestSeqRef.current !== reqSeq) {
              await reader.cancel().catch(() => {});
              return;
            }
            buffer += value;
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              let parsedRaw: unknown;
              try {
                parsedRaw = JSON.parse(trimmed);
              } catch {
                continue;
              }
              const ev = streamEventSchema.safeParse(parsedRaw);
              if (!ev.success) {
                // Handle malformed done event gracefully instead of dropping recommendations
                if (
                  parsedRaw &&
                  typeof parsedRaw === "object" &&
                  (parsedRaw as Record<string, unknown>).type === "done"
                ) {
                  const validated = validateClientResponse(
                    (parsedRaw as Record<string, unknown>).response,
                    text,
                    askedQuestions.slice(0, -1),
                    historyPayload.slice(0, -1),
                  );
                  receivedDone = true;
                  applyCompleted(validated);
                }
                continue;
              }

              if (ev.data.type === "meta") {
                setMode(ev.data.mode);
              } else if (ev.data.type === "delta") {
                accumulated += ev.data.text;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === replyId ? { ...m, content: accumulated } : m,
                  ),
                );
              } else if (ev.data.type === "done") {
                receivedDone = true;
                const validated = validateClientResponse(
                  ev.data.response,
                  text,
                  askedQuestions.slice(0, -1),
                  historyPayload.slice(0, -1),
                );
                applyCompleted(validated);
              } else if (ev.data.type === "error") {
                receivedDone = true;
                const fallbackResp = validateClientResponse(
                  ev.data.response || { answer: ev.data.message },
                  text,
                  askedQuestions.slice(0, -1),
                  historyPayload.slice(0, -1),
                );
                applyCompleted(fallbackResp);
              }
            }
          }

          // Process any trailing line without newline
          if (!receivedDone && buffer.trim()) {
            try {
              const trailing = JSON.parse(buffer.trim()) as Record<string, unknown>;
              if (trailing.type === "done") {
                receivedDone = true;
                applyCompleted(
                  validateClientResponse(
                    trailing.response,
                    text,
                    askedQuestions.slice(0, -1),
                    historyPayload.slice(0, -1),
                  ),
                );
              }
            } catch {}
          }

          // Guarantee 4 recommendations even if stream ended without a done event
          if (!receivedDone) {
            const validated = validateClientResponse(
              accumulated.trim() ? { answer: accumulated } : null,
              text,
              askedQuestions.slice(0, -1),
              historyPayload.slice(0, -1),
            );
            applyCompleted(validated);
          }
          return;
        }

        // Legacy plain-text stream fallback
        const reader = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        let accumulated = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (requestSeqRef.current !== reqSeq) return;
          accumulated += value;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === replyId ? { ...m, content: accumulated } : m,
            ),
          );
        }
        const fallbackResp = validateClientResponse(
          accumulated.trim() ? { answer: accumulated } : null,
          text,
          askedQuestions.slice(0, -1),
          historyPayload.slice(0, -1),
        );
        applyCompleted(fallbackResp);
      } catch {
        if (ctrl.signal.aborted) {
          setMessages((prev) => {
            const target = prev.find((m) => m.id === replyId);
            if (!target) return prev;
            if (!target.content.trim()) {
              return prev.filter((m) => m.id !== replyId);
            }
            const localMeta = generateLocalResponse({
              question: text,
              history: historyPayload.slice(0, -1),
              askedQuestions: askedQuestions.slice(0, -1),
              modeLabel: "fallback",
              fallbackUsed: true,
            });
            return prev.map((m) =>
              m.id === replyId
                ? {
                    ...m,
                    streaming: false,
                    suggestions: localMeta.suggestions,
                    sources: localMeta.sources,
                    mode: "fallback",
                  }
                : m,
            );
          });
        } else {
          const localFallback = generateLocalResponse({
            question: text,
            history: historyPayload.slice(0, -1),
            askedQuestions: askedQuestions.slice(0, -1),
            modeLabel: "fallback",
            fallbackUsed: true,
          });
          setNotice("Connection unavailable. Switched to local mode.");
          applyCompleted(localFallback);
        }
      } finally {
        if (requestSeqRef.current === reqSeq) {
          inFlightRef.current = false;
          setBusy(false);
        }
      }
    },
    [],
  );

  function stopStreaming() {
    controllerRef.current?.abort();
  }

  function resetConversation() {
    requestSeqRef.current += 1;
    controllerRef.current?.abort();
    speechRef.current?.abort();
    window.speechSynthesis?.cancel();
    inFlightRef.current = false;
    setBusy(false);
    setSpeakingId(null);
    setListening(false);
    setCopiedId(null);
    setMessages([]);
    setMode(undefined);
    setQuery("");
    setNotice("");
    setShowScrollBtn(false);
    stickToBottomRef.current = true;
    inputRef.current?.focus();
  }

  function regenerateLatest() {
    if (busy || messages.length < 2) return;
    let lastUserText = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        lastUserText = messages[i].content;
        break;
      }
    }
    if (!lastUserText) return;
    sendMessage(lastUserText, { regenerate: true });
  }

  function toggleVoiceInput() {
    if (listening) {
      speechRef.current?.abort();
      return;
    }
    const w = window as VoiceWindow;
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) return;
    const rec = (speechRef.current = new Rec());
    rec.lang = "en-IN";
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || "";
      setQuery(transcript.slice(0, 500));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setNotice("Voice input unavailable. Type your question instead.");
    };
    try {
      rec.start();
      setListening(true);
      setNotice("Listening…");
    } catch {
      setNotice("Voice input unavailable.");
    }
  }

  function toggleSpeak(id: string, text: string) {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(stripMarkdownForSpeech(text));
    utterance.onstart = () => setSpeakingId(id);
    utterance.onend = utterance.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utterance);
  }

  async function copyMessage(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(stripMarkdownForSpeech(text));
      setCopiedId(id);
      setNotice("Copied response.");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setNotice("Select the text to copy it.");
    }
  }

  const lastMessage = messages[messages.length - 1];
  const lastAssistantIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return i;
    }
    return -1;
  })();

  const activeSuggestions =
    !busy &&
    lastMessage?.role === "assistant" &&
    !lastMessage.streaming &&
    lastMessage.suggestions?.length === 4
      ? lastMessage.suggestions
      : null;

  return (
    <Modal title="SK Personal AI" close={close} cls="chat">
      <div className="row spread chatStatusRow">
        <div className="row chatIdentity">
          <span className="chatAvatar">
            <Orb active={busy || Boolean(speakingId) || listening} />
            <i className="statusDot" aria-hidden="true" />
          </span>
          <div className="chatMeta">
            <small className="chatOnlineLabel">
              <span>Online</span>
              <span className="chatRoleText"> · Official Portfolio Assistant</span>
            </small>
            <span className="chatModeBadge">{formatModeLabel(mode)}</span>
          </div>
        </div>
        <button
          type="button"
          className="icon chatNewBtn"
          aria-label="New conversation"
          title="New conversation"
          onClick={resetConversation}
        >
          <RotateCcw />
        </button>
      </div>

      <div className="chatScrollWrap">
        <div
          ref={wrapRef}
          className="history"
          role="log"
          aria-live="polite"
          aria-label="SK Personal AI conversation"
          onScroll={handleScroll}
        >
          <div className="chatWelcome">
            <ChatMarkdown
              text={ASSISTANT_IDENTITY.welcome.en}
              onInternalNavigate={close}
            />
          </div>

          {!messages.length && (
            <div
              className="chatSuggestions initial"
              role="group"
              aria-label="Suggested starter questions"
            >
              <small className="chatSuggestLabel">
                <Sparkles /> Suggested questions
              </small>
              <div className="chatSuggestGrid">
                {ASSISTANT_IDENTITY.initialSuggestions.en.map((prompt) => (
                  <button
                    type="button"
                    key={prompt}
                    className="chatChip"
                    disabled={busy}
                    onClick={() => sendMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) =>
            msg.role === "user" ? (
              <div className="userMsg" key={msg.id}>
                {msg.content}
              </div>
            ) : (
              <div className="replyBlock" key={msg.id}>
                <div className={`reply${msg.error ? " replyError" : ""}`}>
                  {msg.content ? (
                    <ChatMarkdown
                      text={msg.content}
                      onInternalNavigate={close}
                    />
                  ) : (
                    <div className="typingDots" aria-label="Thinking…">
                      <span className="srOnly">Thinking…</span>
                      <i />
                      <i />
                      <i />
                    </div>
                  )}

                  {!msg.streaming && msg.sources && msg.sources.length > 0 && (
                    <div
                      className="chatSources"
                      aria-label="Verified portfolio links"
                    >
                      {msg.sources.map((src) => {
                        const isAsset = /\.(pdf|png|webp|jpg)$/i.test(src.href);
                        if (src.type === "internal" && !isAsset) {
                          return (
                            <Link
                              key={src.href}
                              href={src.href}
                              className="chatSourcePill"
                              onClick={close}
                            >
                              {src.label}
                              <ArrowUpRight />
                            </Link>
                          );
                        }
                        return (
                          <a
                            key={src.href}
                            href={src.href}
                            className="chatSourcePill"
                            target={
                              src.href.startsWith("mailto:")
                                ? undefined
                                : "_blank"
                            }
                            rel={
                              src.href.startsWith("mailto:")
                                ? undefined
                                : "noopener noreferrer"
                            }
                          >
                            {src.label}
                            <ArrowUpRight />
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {!msg.streaming && msg.content && (
                    <div className="row chatActions">
                      <button
                        type="button"
                        aria-label="Copy response"
                        title="Copy response"
                        onClick={() => copyMessage(msg.id, msg.content)}
                      >
                        {copiedId === msg.id ? <Check /> : <Copy />}
                      </button>
                      {idx === lastAssistantIdx && (
                        <button
                          type="button"
                          aria-label="Regenerate response"
                          title="Regenerate response"
                          disabled={busy}
                          onClick={regenerateLatest}
                        >
                          <RefreshCw />
                        </button>
                      )}
                      {canSpeak && (
                        <button
                          type="button"
                          aria-label={
                            speakingId === msg.id
                              ? "Stop reading aloud"
                              : "Read response aloud"
                          }
                          aria-pressed={speakingId === msg.id}
                          title="Read aloud"
                          onClick={() => toggleSpeak(msg.id, msg.content)}
                        >
                          <Volume2 />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {idx === lastAssistantIdx && activeSuggestions && (
                  <div
                    className="chatSuggestions followUp"
                    role="group"
                    aria-label="Recommended follow-up questions"
                  >
                    <small className="chatSuggestLabel">
                      <Sparkles /> Follow-up questions
                    </small>
                    <div className="chatSuggestGrid">
                      {activeSuggestions.map((prompt) => (
                        <button
                          type="button"
                          key={prompt}
                          className="chatChip"
                          disabled={busy}
                          onClick={() => sendMessage(prompt)}
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ),
          )}
        </div>

        {showScrollBtn && (
          <button
            type="button"
            className="chatScrollBtn"
            aria-label="Scroll to latest message"
            onClick={() => scrollToBottom(true)}
          >
            <ArrowDown /> Latest
          </button>
        )}
      </div>

      <small className="chatNotice" role="status">
        {listening ? "Listening…" : notice === "Listening…" ? "" : notice}
      </small>

      <form
        className="row chatForm"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(query);
        }}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Question"
          placeholder="Ask about skills, projects, research…"
          maxLength={500}
        />
        {canListen && (
          <button
            type="button"
            className="icon"
            aria-label="Voice input"
            aria-pressed={listening}
            onClick={toggleVoiceInput}
          >
            <Mic />
          </button>
        )}
        {busy ? (
          <button
            type="button"
            className="icon chatStopBtn"
            aria-label="Stop response"
            onClick={stopStreaming}
          >
            <Square />
          </button>
        ) : (
          <button
            type="submit"
            className="icon chatSendBtn"
            disabled={!query.trim()}
            aria-label="Send question"
          >
            <Send />
          </button>
        )}
      </form>
    </Modal>
  );
}
