import { useEffect, useRef, useState } from "react";
import { askAssistant, askPublicAssistant } from "../api/assistant.js";

/* Floating chat assistant.
   mode="public"  -> landing page: product questions only
   mode="private" -> dashboard: live data lookups (role-aware)          */

const SUGGESTIONS = {
  public: ["What modules are included?", "How do I sign in?", "How do payments work?"],
  private: ["How many unpaid invoices?", "Which medicines expire soon?", "How many beds are available?"],
};

export default function AssistantWidget({ mode = "private" }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open]);

  const ask = async (text) => {
    const question = (text ?? input).trim();
    if (!question || busy) return;
    setInput("");
    setMessages((m) => [...m, { from: "user", text: question }]);
    setBusy(true);
    try {
      const fn = mode === "public" ? askPublicAssistant : askAssistant;
      const r = await fn(question);
      setMessages((m) => [...m, { from: "bot", text: r.answer, source: r.source }]);
    } catch (e) {
      setMessages((m) => [...m, { from: "bot", error: true, text: e.response?.data?.message || e.message }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* Floating bubble */}
      <button
        onClick={() => setOpen(!open)}
        title="MediCare Assistant"
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-teal-500 text-white shadow-lg hover:bg-teal-600 grid place-items-center transition-colors overflow-hidden"
      >
        {open ? (
          <span className="text-xl leading-none">✕</span>
        ) : (
          <img src="/assistant-icon.png" alt="" className="w-10 h-10 object-contain" />
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-40 w-[min(24rem,calc(100vw-3rem))] bg-white rounded-2xl shadow-2xl border border-teal-100 overflow-hidden flex flex-col max-h-[70vh]">
          <div className="bg-teal-600 text-white px-4 py-3 flex items-center gap-3 justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/assistant-icon.png" alt="" className="w-8 h-8 object-contain shrink-0" />
              <div>
                <div className="font-display font-bold leading-tight">MediCare Assistant</div>
                <div className="text-[11px] text-teal-100/80">
                  {mode === "public" ? "Product questions · sign in for live data" : "Answers from your live records · read-only"}
                </div>
              </div>
            </div>
            {messages.length > 0 && (
              <button onClick={() => setMessages([])} className="text-xs bg-white/15 hover:bg-white/25 rounded-lg px-2.5 py-1 shrink-0">
                Clear
              </button>
            )}
          </div>

          <div ref={bodyRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface/60">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-ink/60">
                  {mode === "public"
                    ? "Hi! Ask me anything about MediCare - modules, roles, payments, or how to get started."
                    : "Hi! Ask me about your live data - invoices, stock, beds, appointments and more."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS[mode].map((s) => (
                    <button key={s} onClick={() => ask(s)}
                      className="text-xs bg-white border border-teal-100 rounded-full px-3 py-1.5 hover:bg-teal-50 text-ink/70">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.from === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                  m.from === "user" ? "bg-teal-500 text-white"
                  : m.error ? "bg-red-50 border border-red-200 text-red-700"
                  : "bg-white border border-teal-100 text-ink"
                }`}>
                  {m.text}
                  {m.source && (
                    <span className="block mt-1.5">
                      <span className="text-[10px] bg-teal-50 text-teal-700 border border-teal-100 rounded-full px-2 py-0.5">
                        {m.source}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            ))}
            {busy && <div className="text-xs text-ink/40">Thinking…</div>}
          </div>

          <div className="p-3 border-t border-teal-100 bg-white">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ask()}
                placeholder={mode === "public" ? "Ask about MediCare…" : "Ask about your data…"}
                className="flex-1 px-3.5 py-2 rounded-lg border border-teal-100 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button onClick={() => ask()} disabled={busy || !input.trim()}
                className="w-10 h-10 rounded-lg bg-teal-500 text-white grid place-items-center hover:bg-teal-600 disabled:opacity-40">
                ➤
              </button>
            </div>
            <p className="text-[10px] text-ink/40 mt-1.5">
              {mode === "public"
                ? "This assistant shares product info only - no hospital data."
                : "Read-only: nothing can be changed from here. Answers come from live records."}
            </p>
          </div>
        </div>
      )}
    </>
  );
}    