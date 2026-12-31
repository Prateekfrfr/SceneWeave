import React, { useEffect, useRef } from "react";
import { Send, Bot, User } from "lucide-react";

export default function AiChat({
  chatInput,
  setChatInput,
  onSend,
  history = [],
  loading = false,
  embedded = false,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, loading]);

  const content = (
    <>
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50" ref={scrollRef}>
        {history.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 p-4">
            <Bot size={48} className="mb-2 opacity-20" />
            <p className="text-sm">Ask Nolan about your story, characters, or plot holes.</p>
          </div>
        ) : (
          history.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === "user" ? "bg-gray-200" : "bg-purple-100"
                }`}
              >
                {msg.role === "user" ? <User size={14} /> : <Bot size={14} className="text-purple-600" />}
              </div>
              <div
                className={`text-sm p-3 rounded-2xl max-w-[85%] ${
                  msg.role === "user"
                    ? "bg-gray-800 text-white rounded-tr-none"
                    : "bg-white border shadow-sm text-gray-800 rounded-tl-none"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
              <Bot size={14} className="text-purple-600" />
            </div>
            <div className="bg-white border shadow-sm px-4 py-3 rounded-2xl rounded-tl-none">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-75" />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-150" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t bg-white">
        <textarea
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          className="w-full h-20 resize-none border rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-100 mb-2"
          placeholder="How can I improve this scene?"
          disabled={loading}
        />
        <button
          onClick={onSend}
          disabled={loading || !chatInput.trim()}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? "Thinking..." : <><Send size={16} /> Send</>}
        </button>
      </div>
    </>
  );

  if (embedded) {
    return <div className="flex flex-col h-full">{content}</div>;
  }

  return (
    <aside className="w-88 bg-white rounded-[2rem] border flex flex-col overflow-hidden">
      <div className="p-4 border-b bg-purple-50 flex items-center gap-2">
        <Bot size={20} className="text-purple-600" />
        <span className="font-bold text-sm text-purple-900">Nolan AI</span>
      </div>
      {content}
    </aside>
  );
}