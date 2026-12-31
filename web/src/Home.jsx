import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  PenTool,
  RefreshCw,
  Eye,
  Lightbulb,
  PlusSquare,
  ChevronDown,
  Send,
  MoreHorizontal,
  Clock,
  Search,
  FileText,
  X,
  Maximize2,
  Minimize2,
} from "lucide-react";

import Graphvis from "../src/GraphVis/Graphvis.jsx";
import AiChat from "./AiChat.jsx";
import ThemeSlider from "./theme/ThemeSlider.jsx";
import { useTheme } from "./theme/ThemeProvider.jsx";
import { useAuth } from "./auth/AuthContext.jsx";
import {
  logout as backendLogout,
  getScriptById,
  updateScript,
  createShareLink,
  syncScriptToRAG,
  chatWithAgent,
  autocompleteScript,
  getScriptGraph,
} from "./auth/api.js";
import { io } from "socket.io-client";
import { jsPDF } from "jspdf";
import JSZip from "jszip";

const Home = () => {
  const navigate = useNavigate();
  const { id: scriptId } = useParams();
  const { session, logout } = useAuth();
  const { segmentIndex, themes, autoEnabled, setThemeByIndex, resetAuto } = useTheme();
  const [graphFullscreen, setGraphFullscreen] = useState(false);
  const [graphVisible, setGraphVisible] = useState(true);
  const [graphNodes, setGraphNodes] = useState([]);
  const [graphEdges, setGraphEdges] = useState([]);
  const [viewMode, setViewMode] = useState("full");

  const [scriptText, setScriptText] = useState("");
  const [scriptTitle, setScriptTitle] = useState("");
  const [access, setAccess] = useState(null);
  const [loadingScript, setLoadingScript] = useState(false);
  const [scriptError, setScriptError] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [ragSyncStatus, setRagSyncStatus] = useState("idle");
  const [selection, setSelection] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatVisible, setChatVisible] = useState(true);
  const [chatMinimized, setChatMinimized] = useState(false);
  const [shareRole, setShareRole] = useState("viewer");
  const [shareResult, setShareResult] = useState(null);
  const [shareError, setShareError] = useState("");
  const [shareCopied, setShareCopied] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [autocompleteSuggestion, setAutocompleteSuggestion] = useState(""); // New state for ghost text
  const [richFormatting, setRichFormatting] = useState(false);
  const [editorHtml, setEditorHtml] = useState("");
  const [formatState, setFormatState] = useState({
    bold: false,
    italic: false,
    underline: false,
  });

  const socketRef = useRef(null);
  const clientIdRef = useRef(`client-${Math.random().toString(36).slice(2)}`);
  const charChangeCountRef = useRef(0);
  const lastInputTextRef = useRef("");
  const localEditRef = useRef(false);

  const editorRef = useRef(null);
  const [grammarMatches, setGrammarMatches] = useState([]);
  const grammarAbortRef = useRef(null);
  const grammarTimeoutRef = useRef(null);
  const autocompleteTimeoutRef = useRef(null); // Ref for debounce
  const isApplyingHighlightsRef = useRef(false);
  const latestTextRef = useRef("");

  /* ---------- GRAPH LOGIC ---------- */
  const getViewModeBackendType = (mode) => {
    switch (mode) {
      case "character": return "character_centric";
      case "timeline": return "timeline";
      case "full": default: return "full_story";
    }
  };

  const fetchAndCacheGraph = useCallback(async (sid, mode, force = false) => {
    if (!sid || !session?.token) return;
    const cacheKey = `graph_cache_${sid}_${mode}`;
    
    if (!force) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try {
          const { nodes, edges } = JSON.parse(cached);
          setGraphNodes(nodes);
          setGraphEdges(edges);
          return;
        } catch {
          localStorage.removeItem(cacheKey);
        }
      }
    }

    try {
      const backendType = getViewModeBackendType(mode);
      const data = await getScriptGraph(session.token, sid, backendType);
      if (data?.nodes && data?.edges) {
        setGraphNodes(data.nodes);
        setGraphEdges(data.edges);
        localStorage.setItem(cacheKey, JSON.stringify(data));
      }
    } catch (e) {
      console.error("Failed to fetch graph:", e);
    }
  }, [session?.token]);

  /* ---------- TEXT EFFECTS ---------- */
  useEffect(() => {
    const wc = scriptText.trim().split(/\s+/).filter(Boolean).length;
    setWordCount(wc);
  }, [scriptText]);

  useEffect(() => {
    // Invalidate other caches when synced, and refresh current
    if (ragSyncStatus === "synced") {
      const modes = ["full", "character", "timeline"];
      modes.forEach(m => {
        if (m !== viewMode) localStorage.removeItem(`graph_cache_${scriptId}_${m}`);
      });
      fetchAndCacheGraph(scriptId, viewMode, true);
    }
  }, [ragSyncStatus, scriptId, viewMode, fetchAndCacheGraph]);

  useEffect(() => {
    fetchAndCacheGraph(scriptId, viewMode);
  }, [scriptId, viewMode, fetchAndCacheGraph]);

  useEffect(() => {
    latestTextRef.current = scriptText;
    if (!localEditRef.current) {
      lastInputTextRef.current = scriptText;
    } else {
      localEditRef.current = false;
    }

    // Autocomplete Debounce (3 seconds of inactivity)
    if (autocompleteTimeoutRef.current) clearTimeout(autocompleteTimeoutRef.current);
    setAutocompleteSuggestion(""); // Clear old suggestion on type

    if (scriptText.length > 50 && access?.permissions?.edit) { // Only if enough context
      autocompleteTimeoutRef.current = setTimeout(async () => {
        try {
          // console.log("Fetching autocomplete...");
          const res = await autocompleteScript(session.token, scriptId, scriptText);
          if (res?.suggestion) {
            console.log("Suggestion generated:", res.suggestion);
            setAutocompleteSuggestion(res.suggestion);
          }
        } catch (e) {
          console.error("Autocomplete failed", e);
        }
      }, 3000);
    }

    return () => clearTimeout(autocompleteTimeoutRef.current);
  }, [scriptText, session?.token, scriptId, access]);

  const escapeHtml = useCallback((value) => {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }, []);

  const escapeAttr = useCallback((value) => {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }, []);

  const applyGrammarHighlights = useCallback(
    (text, matches) => {
      if (!matches?.length) return escapeHtml(text);
      const sorted = [...matches].sort((a, b) => a.offset - b.offset);
      let result = "";
      let lastIndex = 0;

      sorted.forEach((match) => {
        if (match.offset < lastIndex) return;
        const start = match.offset;
        const end = match.offset + match.length;
        result += escapeHtml(text.slice(lastIndex, start));
        const snippet = text.slice(start, end);
        const message = match.message || "Grammar issue";
        const replacement = match.replacements?.[0]?.value;
        const attrs = [
          "class=\"grammar-error\"",
          `title=\"${escapeAttr(message)}\"`,
          `data-offset=\"${start}\"`,
          `data-length=\"${match.length}\"`,
        ];
        if (replacement) {
          attrs.push(`data-replacement=\"${escapeAttr(replacement)}\"`);
        }
        result += `<span ${attrs.join(" ")}>${escapeHtml(snippet)}</span>`;
        lastIndex = end;
      });

      result += escapeHtml(text.slice(lastIndex));
      return result;
    },
    [escapeHtml, escapeAttr]
  );

  const getCaretOffset = useCallback(() => {
    const selectionObj = window.getSelection();
    if (!selectionObj || selectionObj.rangeCount === 0) return null;
    const range = selectionObj.getRangeAt(0);
    const editor = editorRef.current;
    if (!editor || !editor.contains(range.startContainer)) return null;
    const preRange = range.cloneRange();
    preRange.selectNodeContents(editor);
    preRange.setEnd(range.startContainer, range.startOffset);
    return preRange.toString().length;
  }, []);

  const setCaretOffset = useCallback((offset) => {
    const editor = editorRef.current;
    if (!editor) return;
    const selectionObj = window.getSelection();
    if (!selectionObj) return;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let currentNode = walker.nextNode();
    let currentOffset = 0;
    while (currentNode) {
      const textLength = currentNode.nodeValue?.length ?? 0;
      if (currentOffset + textLength >= offset) {
        const range = document.createRange();
        range.setStart(currentNode, Math.max(0, offset - currentOffset));
        range.collapse(true);
        selectionObj.removeAllRanges();
        selectionObj.addRange(range);
        return;
      }
      currentOffset += textLength;
      currentNode = walker.nextNode();
    }
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selectionObj.removeAllRanges();
    selectionObj.addRange(range);
  }, []);

  const checkGrammar = useCallback(async (text, signal) => {
    const params = new URLSearchParams();
    params.append("text", text);
    params.append("language", "en-US");

    const response = await fetch("https://api.languagetool.org/v2/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      signal,
    });

    if (!response.ok) {
      throw new Error("Grammar check failed");
    }

    const data = await response.json();
    return data?.matches || [];
  }, []);

  useEffect(() => {
    if (grammarTimeoutRef.current) {
      clearTimeout(grammarTimeoutRef.current);
    }
    if (grammarAbortRef.current) {
      grammarAbortRef.current.abort();
    }

    const trimmed = scriptText.trim();
    if (!trimmed) {
      setGrammarMatches([]);
      return;
    }

    grammarTimeoutRef.current = setTimeout(async () => {
      const controller = new AbortController();
      grammarAbortRef.current = controller;
      const currentText = scriptText;
      try {
        const matches = await checkGrammar(currentText, controller.signal);
        if (latestTextRef.current !== currentText) return;
        setGrammarMatches(matches);
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }, 800);

    return () => {
      if (grammarTimeoutRef.current) {
        clearTimeout(grammarTimeoutRef.current);
      }
    };
  }, [scriptText, checkGrammar]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const shouldPreserveCaret = document.activeElement === editor;
    const caretOffset = shouldPreserveCaret ? getCaretOffset() : null;
    
    if (richFormatting) return;
    let html = applyGrammarHighlights(scriptText, grammarMatches);
    if (autocompleteSuggestion) {
      html += `<span class="ghost-text text-gray-400 pointer-events-none select-none" contentEditable="false">${escapeHtml(autocompleteSuggestion)}</span>`;
    }

    isApplyingHighlightsRef.current = true;
    editor.innerHTML = html || "";
    isApplyingHighlightsRef.current = false;
    if (shouldPreserveCaret && caretOffset !== null) {
      setCaretOffset(caretOffset);
    }
  }, [scriptText, grammarMatches, autocompleteSuggestion, applyGrammarHighlights, getCaretOffset, setCaretOffset, escapeHtml]);

  const handleEditorKeyDown = (e) => {
    if (e.key === "Tab" && autocompleteSuggestion) {
      e.preventDefault();
      // Insert suggestion at end (simple) or at caret?
      // Since we fetched based on "text_so_far", appending to end of current text node is safest if we assume linear writing.
      // But user might be editing in middle.
      // For MVP, let's append to the text state. 
      // If we want to be smarter, we'd need to track WHERE the cursor was when we fetched.
      // Given "text_so_far" in request was likely whole text, we append.
      const newText = scriptText + autocompleteSuggestion; // Or insert at cursor if possible
      setScriptText(newText);
      if (editorRef.current) {
        editorRef.current.innerText = newText;
        // Move caret to end
        setCaretOffset(newText.length);
      }
      setAutocompleteSuggestion("");
    }
  };

  const handleEditorInput = useCallback(() => {
    if (isApplyingHighlightsRef.current) return;
    
    let text = editorRef.current?.innerText ?? "";
    const ghostNode = editorRef.current?.querySelector(".ghost-text");
    if (ghostNode) {
      const ghostText = ghostNode.innerText;
      if (text.endsWith(ghostText)) {
        text = text.slice(0, -ghostText.length);
      }
    }

    const diff = Math.abs(text.length - (lastInputTextRef.current?.length || 0));
    charChangeCountRef.current += diff || 1;
    if (ragSyncStatus === "synced") setRagSyncStatus("idle");
    lastInputTextRef.current = text;
    localEditRef.current = true;
    setScriptText(text);
    if (richFormatting) {
      setEditorHtml(editorRef.current?.innerHTML || "");
    }
  }, [ragSyncStatus, richFormatting]);

  useEffect(() => {
    if (!richFormatting) return;
    if (!editorRef.current) return;
    if (editorRef.current.innerHTML !== editorHtml) {
      editorRef.current.innerHTML = editorHtml || "";
    }
  }, [editorHtml, richFormatting]);

  const applyFormat = useCallback((command) => {
    if (typeof document === "undefined") return;
    editorRef.current?.focus();
    document.execCommand(command);
    setRichFormatting(true);
    setEditorHtml(editorRef.current?.innerHTML || "");
    setFormatState({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
    });
  }, []);

  const updateSelectionFromWindow = useCallback(() => {
    const selectionObj = window.getSelection();
    if (!selectionObj || selectionObj.rangeCount === 0) return;
    setSelection(selectionObj.toString() || "");
    setFormatState({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
    });
  }, []);

  const handleEditorClick = useCallback(
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.classList.contains("grammar-error")) return;
      const replacement = target.dataset.replacement;
      const offset = Number(target.dataset.offset);
      const length = Number(target.dataset.length);
      if (!replacement || Number.isNaN(offset) || Number.isNaN(length)) return;
      setScriptText((prev) => prev.slice(0, offset) + replacement + prev.slice(offset + length));
    },
    [setScriptText]
  );

  const loadScript = useCallback(async () => {
    if (!session?.token || !scriptId) return;
    setLoadingScript(true);
    setScriptError("");
    try {
      const data = await getScriptById(session.token, scriptId);
      const content = data?.script?.content || "";
      setScriptTitle(data?.script?.title || "");
      setScriptText(content);
      setEditorHtml(content ? escapeHtml(content).replace(/\n/g, "<br/>") : "");
      setAccess(data?.access || null);
    } catch (err) {
      setScriptError(err?.message || "Failed to load script");
    } finally {
      setLoadingScript(false);
    }
  }, [scriptId, session?.token]);

  useEffect(() => {
    loadScript();
  }, [loadScript]);

  useEffect(() => {
    if (!scriptId || !session?.token) return;
    if (!access?.permissions?.edit) return;
    const timeout = setTimeout(async () => {
      try {
        if (socketRef.current?.connected) {
          socketRef.current.emit("script-update", {
            scriptId,
            title: scriptTitle,
            content: scriptText,
            clientId: clientIdRef.current,
          });
        } else {
          await updateScript(session.token, scriptId, {
            title: scriptTitle,
            content: scriptText,
          });
        }
      } catch {
        // ignore autosave errors
      }
    }, 800);

    return () => clearTimeout(timeout);
  }, [scriptId, session?.token, scriptTitle, scriptText, access?.permissions?.edit]);

  useEffect(() => {
    if (!scriptId || !session?.token) return;
    if (!access?.permissions?.edit) return;

    const interval = setInterval(async () => {
      if (charChangeCountRef.current > 0) {
        setRagSyncStatus("syncing");
        try {
          await syncScriptToRAG(session.token, scriptId);
          charChangeCountRef.current = 0;
          setRagSyncStatus("synced");
        } catch (err) {
          setRagSyncStatus("idle");
        }
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [scriptId, session?.token, access?.permissions?.edit]);

  useEffect(() => {
    if (!scriptId || !session?.token) return;
    const socket = io(import.meta.env.VITE_API_BASE_URL || "http://localhost:5000", {
      auth: { mode: "firebase", token: session.token },
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join-script", { scriptId });
    });

    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("script-state", (payload) => {
      if (payload?.title !== undefined) setScriptTitle(payload.title || "");
      if (payload?.content !== undefined) {
        const content = payload.content || "";
        setScriptText(content);
        setEditorHtml(content ? escapeHtml(content).replace(/\n/g, "<br/>") : "");
      }
      if (payload?.access) setAccess(payload.access);
    });

    socket.on("script-updated", (payload) => {
      if (payload?.clientId && payload.clientId === clientIdRef.current) return;
      if (payload?.title !== undefined) setScriptTitle(payload.title || "");
      if (payload?.content !== undefined) {
        const content = payload.content || "";
        setScriptText(content);
        setEditorHtml(content ? escapeHtml(content).replace(/\n/g, "<br/>") : "");
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [scriptId, session?.token]);

  /* ---------- ACTIONS ---------- */
  const handleRewrite = () => {
    if (!selection) return alert("Select text first");
    alert("Rewrite triggered");
  };

  const handleLogout = async () => {
    try {
      if (session?.token) {
        await backendLogout(session.token);
      }
    } catch {
      // ignore backend errors
    } finally {
      await logout();
      navigate("/login", { replace: true });
    }
  };

  const handleShare = async () => {
    if (!scriptId || !access?.permissions?.createShareLink) return;
    setShareError("");
    setShareResult(null);
    try {
      const result = await createShareLink(session.token, scriptId, { role: shareRole });
      setShareResult(result);
    } catch (err) {
      setShareError(err?.message || "Failed to create share link");
    }
  };

  const handleCopyShare = async () => {
    if (!shareResult?.url) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${shareResult.url}`);
      setShareCopied(true);
      setTimeout(() => {
        setShareCopied(false);
        setShareResult(null);
      }, 1000);
    } catch {
      // ignore
    }
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePublish = async (format) => {
    if (publishing) return;
    setPublishing(true);
    try {
      const safeTitle = (scriptTitle || "Untitled Script").trim() || "Untitled Script";
      const content = scriptText || "";

      if (format === "pdf") {
        const doc = new jsPDF({ unit: "pt", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 48;
        const textWidth = pageWidth - margin * 2;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text(safeTitle, margin, 60);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);
        const lines = doc.splitTextToSize(content, textWidth);
        let y = 90;
        const lineHeight = 16;

        lines.forEach((line) => {
          if (y > pageHeight - margin) {
            doc.addPage();
            y = margin;
          }
          doc.text(line, margin, y);
          y += lineHeight;
        });

        doc.save(`${safeTitle}.pdf`);
      }

      if (format === "epub") {
        const zip = new JSZip();
        zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
        zip.file(
          "META-INF/container.xml",
          `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
        );

        const id = `script-${Date.now()}`;
        const chapterContent = content
          .split(/\n{2,}/)
          .map((para) => `<p>${escapeHtml(para.trim()).replace(/\n/g, "<br/>")}</p>`)
          .join("\n");

        zip.file(
          "OEBPS/content.opf",
          `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${escapeHtml(safeTitle)}</dc:title>
    <dc:language>en</dc:language>
    <dc:identifier id="bookid">${id}</dc:identifier>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`
        );

        zip.file(
          "OEBPS/chapter.xhtml",
          `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <title>${escapeHtml(safeTitle)}</title>
  </head>
  <body>
    <h1>${escapeHtml(safeTitle)}</h1>
    ${chapterContent || "<p></p>"}
  </body>
</html>`
        );

        const blob = await zip.generateAsync({ type: "blob" });
        downloadBlob(blob, `${safeTitle}.epub`);
      }
    } finally {
      setPublishing(false);
      setPublishOpen(false);
    }
  };

  const handleChatSend = async () => {
    if (!chatInput.trim() || !session?.token || !scriptId) return;

    const userMessage = { role: "user", content: chatInput };
    setChatHistory((prev) => [...prev, userMessage]);
    setChatInput("");
    setChatLoading(true);

    try {
      const result = await chatWithAgent(session.token, scriptId, chatInput, chatHistory);
      const assistantMessage = { role: "assistant", content: result.response };
      setChatHistory((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        role: "assistant",
        content: "Sorry, I encountered an error answering your question.",
      };
      setChatHistory((prev) => [...prev, errorMessage]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-bg text-fg overflow-hidden transition-colors duration-300">

      {/* TOP BAR */}
      <header className="flex items-center justify-between px-8 py-3 surface-ghost backdrop-blur border-b">
        <div className="flex gap-4">
          <ToolButton icon={<FileText size={18} />} label="Scripts" onClick={() => navigate("/scripts")} />
          <ToolButton
            icon={<PenTool size={18} />}
            label="Img Generation"
            onClick={() => alert("Image generation coming soon")}
          />
          {/*<ToolButton icon={<RefreshCw size={18} />} label="Rewrite" onClick={handleRewrite} />*/}
          <ToolButton
            icon={<Eye size={18} />}
            label="Story Graph"
            onClick={() => {
              setGraphVisible(true);
              setGraphFullscreen(false);
            }}
          />
          {/*<ToolButton icon={<Lightbulb size={18} />} label="Brainstorm" />
          <ToolButton icon={<PlusSquare size={18} />} label="More" /> */}
        </div>
        <div className="flex items-center gap-3">
              <button
                onClick={() => {
                setChatVisible(true);
                setChatMinimized(false);
              }}
              className="text-sm font-bold px-4 py-2 rounded-2xl surface"
              >
              Chatbot
              </button>
              {scriptId && (
            
              <div className="flex items-center gap-2 surface rounded-2xl px-3 py-2">
              
              <select
                value={shareRole}
                onChange={(e) => setShareRole(e.target.value)}
                className="text-xs font-bold bg-transparent"
                disabled={!access?.permissions?.createShareLink}
              >
                <option value="viewer">Viewer</option>
                <option value="commenter">Commenter</option>
                <option value="editor">Editor</option>
              </select>
              <button
                onClick={handleShare}
                disabled={!access?.permissions?.createShareLink}
                className="text-xs font-bold px-2 py-1 rounded-xl bg-purple-100 text-purple-700 disabled:opacity-60"
              >
                Share
              </button>
              <button
                onClick={() => setPublishOpen(true)}
                className="text-xs font-bold px-2 py-1 rounded-xl bg-green-100 text-green-700"
              >
                Publish
              </button>
            </div>
          )}
          <ThemeSlider
            segmentIndex={segmentIndex}
            themes={themes}
            autoEnabled={autoEnabled}
            onChange={setThemeByIndex}
            onReset={resetAuto}
            compact
            className="w-56"
          />
          <button
            onClick={handleLogout}
            className="text-sm font-bold px-4 py-2 rounded-2xl bg-red-50 text-red-600 border"
          >
            Logout
          </button>
          
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div className="flex flex-1 gap-6 p-6 overflow-hidden">

        {/* GRAPH SIDEBAR */}
        {!graphFullscreen && graphVisible && (
          <aside className="w-[420px] shrink-0 surface rounded-[2rem] overflow-hidden">
            <GraphHeader
              onFullscreen={() => {
                setGraphVisible(true);
                setGraphFullscreen(true);
              }}
              onClose={() => {
                setGraphFullscreen(false);
                setGraphVisible(false);
              }}
            />
            <div className="h-[calc(100%-56px)]">
              <Graphvis 
                embedded 
                nodes={graphNodes} 
                edges={graphEdges} 
                viewMode={viewMode} 
                onViewModeChange={setViewMode}
                onRefreshGraph={() => fetchAndCacheGraph(scriptId, viewMode)}
              />
            </div>
          </aside>
        )}

        {/* FULLSCREEN GRAPH */}
        {graphFullscreen && (
          <div className="fixed inset-0 z-50 surface">
            <GraphHeader
              fullscreen
              onExit={() => setGraphFullscreen(false)}
              onClose={() => {
                setGraphFullscreen(false);
                setGraphVisible(false);
              }}
            />
            <div className="h-[calc(100%-56px)]">
              <Graphvis
                nodes={graphNodes}
                edges={graphEdges}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onRefreshGraph={() => fetchAndCacheGraph(scriptId, viewMode)}
                onMinimise={() => setGraphFullscreen(false)}
                onClose={() => {
                  setGraphFullscreen(false);
                  setGraphVisible(false);
                }}
              />
            </div>
          </div>
        )}

        {/* EDITOR + CHAT */}
        {!graphFullscreen && (
          <>
            {/* EDITOR */}
            <main className="flex-[2.5] surface rounded-[2rem] flex flex-col overflow-hidden">

              {/* Editor Toolbar */}
              <div className="px-6 py-3 border-b flex justify-between text-fg/60">
                <div className="flex gap-4 font-bold">
                  <button
                    onClick={() => applyFormat("bold")}
                    type="button"
                    className={formatState.bold ? "text-black" : ""}
                  >
                    B
                  </button>
                  <button
                    onClick={() => applyFormat("italic")}
                    className={`italic ${formatState.italic ? "text-black" : ""}`}
                    type="button"
                  >
                    i
                  </button>
                  <button
                    onClick={() => applyFormat("underline")}
                    className={`underline ${formatState.underline ? "text-black" : ""}`}
                    type="button"
                  >
                    u
                  </button>
                </div>
                <div className="flex gap-4">
                  <Search size={18} />
                  <Clock size={18} />
                  <MoreHorizontal size={18} />
                </div>
              </div>

              {/* FIX: Added 'overflow-hidden' to this container. 
                  This forces the container to stay within the parent height, 
                  allowing the child editor to scroll.
              */}
              <div className="flex-1 p-12 flex flex-col overflow-hidden">
                <input
                  className="text-3xl font-black mb-4 bg-transparent outline-none" // added bg-transparent/outline-none for cleaner UI
                  value={scriptTitle}
                  onChange={(e) => setScriptTitle(e.target.value)}
                  placeholder={scriptId ? "Script title" : "Create a script to start"}
                  disabled={!access?.permissions?.edit}
                />

                <div
                  ref={editorRef}
                  contentEditable={!!access?.permissions?.edit}
                  className="flex-1 text-xl leading-[1.8] focus:outline-none whitespace-pre-wrap overflow-y-auto pr-4 scrollbar-hide"
                  onInput={handleEditorInput}
                  onMouseUp={updateSelectionFromWindow}
                  onKeyUp={updateSelectionFromWindow}
                  onClick={handleEditorClick}
                  onKeyDown={handleEditorKeyDown}
                  data-placeholder={
                    loadingScript
                      ? "Loading script..."
                      : scriptError
                        ? scriptError
                        : scriptId
                          ? "Start typing your novel..."
                          : "Select or create a script from the Scripts page"
                  }
                  suppressContentEditableWarning
                  role="textbox"
                  aria-multiline="true"
                />

                <div className="mt-4 flex justify-between text-xs text-fg/60 shrink-0"> {/* Added shrink-0 to prevent footer squishing */}
                  <div className="flex items-center gap-3">
                    <span>{wordCount} words</span>
                    <span
                      className="flex items-center gap-1.5"
                      title={
                        ragSyncStatus === "synced"
                          ? "AI Context Synced"
                          : ragSyncStatus === "syncing"
                            ? "Syncing to AI..."
                            : "Changes pending sync"
                      }
                    >
                      <RefreshCw
                        size={16}
                        strokeWidth={3}
                        className={`${
                          ragSyncStatus === "syncing"
                            ? "animate-spin text-purple-500"
                            : ragSyncStatus === "synced"
                              ? "text-green-500"
                              : "text-fg/30"
                        }`}
                      />
                      {ragSyncStatus === "syncing" && (
                        <span className="font-bold text-purple-500">Syncing...</span>
                      )}
                    </span>
                  </div>
                  <span>{socketConnected ? "Live" : "Offline"}</span>
                </div>
                
                {(shareResult?.url || shareError) && (
                  <div className="mt-4 text-xs">
                    {shareError && (
                      <div className="text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
                        {shareError}
                      </div>
                    )}
                    {shareResult?.url && (
                      <div className="text-gray-600 bg-gray-50 border rounded-lg p-2">
                        <div className="break-all">{`${window.location.origin}${shareResult.url}`}</div>
                        <button
                          onClick={handleCopyShare}
                          className="mt-2 text-purple-600 font-bold"
                        >
                          {shareCopied ? "Link copied" : "Copy link"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
                
              </div>
            </main>

            {/* AI CHAT */}
            {chatVisible && (
              <aside className={`w-88 surface rounded-[2rem] flex flex-col overflow-hidden ${chatMinimized ? "h-14" : ""}`}>
                <div className="h-14 px-4 flex items-center justify-between border-b surface-ghost backdrop-blur">
                  <span className="text-sm font-black tracking-wide">Chatbot</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setChatMinimized((v) => !v)}
                      className="text-xs font-bold p-2 rounded-lg surface-muted"
                      aria-label="Minimize chat"
                    >
                      <Minimize2 size={16} />
                    </button>
                    <button
                      onClick={() => setChatVisible(false)}
                      className="text-xs font-bold p-2 rounded-lg surface-muted"
                      aria-label="Close chat"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
                {!chatMinimized && (
                  <AiChat
                    embedded
                    chatInput={chatInput}
                    setChatInput={setChatInput}
                    onSend={handleChatSend}
                    history={chatHistory}
                    loading={chatLoading}
                  />
                )}
              </aside>
            )}
          </>
        )}
      </div>

      {publishOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30">
          <div className="surface rounded-2xl p-6 w-[420px] border shadow-xl">
            <h3 className="text-lg font-bold mb-2">Publish Script</h3>
            <p className="text-sm text-fg/70 mb-4">
              Are you sure you want to publish this script? Choose a format to export.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handlePublish("pdf")}
                disabled={publishing}
                className="flex-1 text-sm font-bold px-4 py-2 rounded-xl bg-purple-600 text-white disabled:opacity-60"
              >
                Export PDF
              </button>
              <button
                onClick={() => handlePublish("epub")}
                disabled={publishing}
                className="flex-1 text-sm font-bold px-4 py-2 rounded-xl bg-indigo-600 text-white disabled:opacity-60"
              >
                Export EPUB
              </button>
            </div>
            <button
              onClick={() => setPublishOpen(false)}
              className="mt-4 w-full text-sm font-bold px-4 py-2 rounded-xl surface-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- HELPERS ---------- */

const ToolButton = ({ icon, label, onClick }) => {
  const buttonRef = useRef(null);

  const handleClick = (event) => {
    const button = buttonRef.current;
    if (button) {
      const rect = button.getBoundingClientRect();
      const diameter = Math.max(button.clientWidth, button.clientHeight);
      const radius = diameter / 2;
      const ripple = document.createElement("span");

      ripple.style.width = ripple.style.height = `${diameter}px`;
      ripple.style.left = `${event.clientX - rect.left - radius}px`;
      ripple.style.top = `${event.clientY - rect.top - radius}px`;
      ripple.className = "ripple-effect";

      const existing = button.getElementsByClassName("ripple-effect")[0];
      if (existing) existing.remove();
      button.appendChild(ripple);
    }

    if (onClick) onClick(event);
  };

  return (
    <button
      ref={buttonRef}
      onClick={handleClick}
      className="relative overflow-hidden flex items-center gap-2 surface px-4 py-2 rounded-2xl shadow-sm transition-all duration-150 ease-out active:scale-95 hover:-translate-y-0.5 hover:shadow-md hover:bg-[color:color-mix(in_srgb,var(--accent)_12%,transparent)]"
    >
      {icon}
      <span className="text-sm font-bold">{label}</span>
      <ChevronDown size={14} />
    </button>
  );
};

const GraphHeader = ({ fullscreen = false, onFullscreen, onExit, onClose }) => (
  <div className="h-14 px-4 flex items-center justify-between border-b surface-ghost backdrop-blur">
    <span className="text-sm font-black tracking-wide">Story Graph</span>
    <div className="flex items-center gap-2">
      {fullscreen ? (
        <button
          onClick={onExit}
          className="text-xs font-bold p-2 rounded-lg surface-muted"
          aria-label="Exit fullscreen"
        >
          <Minimize2 size={16} />
        </button>
      ) : (
        <button
          onClick={onFullscreen}
          className="text-xs font-bold p-2 rounded-lg surface-muted"
          aria-label="Enter fullscreen"
        >
          <Maximize2 size={16} />
        </button>
      )}
      {onClose && (
        <button
          onClick={onClose}
          className="text-xs font-bold p-2 rounded-lg surface-muted"
          aria-label="Close story graph"
        >
          <X size={16} />
        </button>
      )}
    </div>
  </div>
);

export default Home;
