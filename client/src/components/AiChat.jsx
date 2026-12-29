import { useState, useRef, useEffect } from "react";
import { sendChatMessage } from "../api";

/*
  AiChat — a floating chat widget that appears on every page.

  How it works:
  - A floating button sits at the bottom-right of the screen at all times
  - Clicking it opens the chat window
  - User types a message, we send it to our backend (/api/ai/chat)
  - Backend sends it to Gemini with product context
  - Gemini responds, we display it in the chat window

  State:
  - open        → is the chat window visible?
  - messages    → array of { role, text } for the conversation
  - input       → what the user is currently typing
  - loading     → waiting for AI response

  Conversation history:
  We keep the full messages array and send it with every new message.
  This is what lets the AI remember previous messages in the conversation.
*/

const WELCOME_MESSAGE = {
  role: "model",
  text: "Hi! 👋 I'm your shopping assistant. Ask me anything — like 'what laptop is best for a student?' or 'show me phones under 15000 ETB'.",
};

function AiChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll to the latest message every time messages update
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus the input field when the chat opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    // Add user message to the conversation immediately
    const userMessage = { role: "user", text };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      /*
        Send the message and the full conversation history.
        We exclude the welcome message (index 0) from history
        because it was not a real AI response — it's just a greeting we set.
        Only send actual conversation turns (after the welcome message).
      */
      const history = updatedMessages.slice(1, -1); // exclude welcome and the new user message
      const data = await sendChatMessage(text, history);

      // Add AI response to the conversation
      setMessages((prev) => [...prev, { role: "model", text: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: `Error: ${err.message || "Could not process your request right now. Please try again."}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Send on Enter key (but not Shift+Enter)
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* ── Floating chat button ── */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-6 right-6 z-50 bg-blue-600 text-white rounded-full w-14 h-14 shadow-lg hover:bg-blue-700 flex items-center justify-center text-2xl"
        aria-label="Open AI shopping assistant"
      >
        {open ? "✕" : "🤖"}
      </button>

      {/* ── Chat window ── */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-80 sm:w-96 bg-white rounded-xl shadow-2xl flex flex-col border border-gray-200 overflow-hidden">

          {/* Header */}
          <div className="bg-blue-600 text-white px-4 py-3 flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <div>
              <p className="font-semibold text-sm">AI Shopping Assistant</p>
              <p className="text-xs opacity-80">Ask me anything about our products</p>
            </div>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-80">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-blue-600 text-white rounded-br-sm"
                      : "bg-gray-100 text-gray-800 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Loading indicator — shows while waiting for AI */}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-3 py-2">
                  <div className="flex gap-1 items-center h-4">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}

            {/* Invisible div at the bottom — we scroll here */}
            <div ref={bottomRef} />
          </div>

          {/* Input area */}
          <div className="border-t border-gray-200 p-2 flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about products..."
              maxLength={500}
              disabled={loading}
              className="flex-1 border rounded-full px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="bg-blue-600 text-white rounded-full w-9 h-9 flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 flex-shrink-0"
            >
              ➤
            </button>
          </div>

        </div>
      )}
    </>
  );
}

export default AiChat;
