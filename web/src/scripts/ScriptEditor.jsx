import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Download, Link2, Save, ArrowLeft } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { createShareLink, exportScript, getScriptById, updateScript } from "../auth/api.js";
import { io } from "socket.io-client";

const formatOptions = [
  { label: "PDF", value: "pdf" },
  { label: "DOCX", value: "docx" },
  { label: "TXT", value: "txt" },
];

const roleOptions = [
  { label: "Editor", value: "editor" },
  { label: "Commenter", value: "commenter" },
  { label: "Viewer", value: "viewer" },
];

export default function ScriptEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();

  const [script, setScript] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [access, setAccess] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [shareRole, setShareRole] = useState("viewer");
  const [shareResult, setShareResult] = useState(null);
  const [shareError, setShareError] = useState("");
  const [exportFormat, setExportFormat] = useState("pdf");
  const [exporting, setExporting] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);
  const clientIdRef = useMemo(() => `editor-${Math.random().toString(36).slice(2)}`, []);

  const permissions = useMemo(() => access?.permissions || {}, [access]);

  const loadScript = useCallback(async () => {
    if (!session?.token || !id) return;
    setLoading(true);
    setError("");
    try {
      const data = await getScriptById(session.token, id);
      setScript(data?.script || null);
      setTitle(data?.script?.title || "");
      setContent(data?.script?.content || "");
      setAccess(data?.access || null);
    } catch (err) {
      setError(err?.message || "Failed to load script");
    } finally {
      setLoading(false);
    }
  }, [id, session?.token]);

  useEffect(() => {
    loadScript();
  }, [loadScript]);

  useEffect(() => {
    if (!id || !session?.token) return;
    const socket = io(import.meta.env.VITE_API_BASE_URL || "http://localhost:5000", {
      auth: { mode: "firebase", token: session.token },
      transports: ["websocket"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join-script", { scriptId: id });
    });

    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("script-state", (payload) => {
      if (payload?.title !== undefined) setTitle(payload.title || "");
      if (payload?.content !== undefined) setContent(payload.content || "");
      if (payload?.access) setAccess(payload.access);
    });

    socket.on("script-updated", (payload) => {
      if (payload?.clientId && payload.clientId === clientIdRef) return;
      if (payload?.title !== undefined) setTitle(payload.title || "");
      if (payload?.content !== undefined) setContent(payload.content || "");
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [id, session?.token, clientIdRef]);

  useEffect(() => {
    if (!permissions?.edit || !id || !session?.token) return;
    const timeout = setTimeout(async () => {
      try {
        const socket = socketRef.current;
        if (socket?.connected) {
          socket.emit("script-update", {
            scriptId: id,
            title,
            content,
            clientId: clientIdRef,
          });
        } else {
          await updateScript(session.token, id, { title, content });
        }
      } catch {
        // ignore autosave errors
      }
    }, 800);

    return () => clearTimeout(timeout);
  }, [permissions?.edit, id, session?.token, title, content, clientIdRef]);

  const handleSave = async () => {
    if (!permissions?.edit) return;
    setSaving(true);
    setError("");
    try {
      const data = await updateScript(session.token, id, { title, content });
      setScript(data?.script || script);
      setAccess(data?.access || access);
    } catch (err) {
      setError(err?.message || "Failed to save script");
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!permissions?.createShareLink) return;
    setShareError("");
    setShareResult(null);
    try {
      const payload = {
        role: shareRole,
      };
      const result = await createShareLink(session.token, id, payload);
      setShareResult(result);
    } catch (err) {
      setShareError(err?.message || "Failed to create share link");
    }
  };

  const handleCopy = async () => {
    if (!shareResult?.url) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${shareResult.url}`);
    } catch {
      // ignore
    }
  };

  const handleExport = async () => {
    if (!permissions?.export) return;
    setExporting(true);
    try {
      const blob = await exportScript(session.token, id, exportFormat);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title || "script"}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.message || "Failed to export script");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-gray-500">Loading script...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-4">
          {error}
        </div>
        <button
          onClick={() => navigate("/scripts")}
          className="mt-4 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold"
        >
          Back to scripts
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF2F8] p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/scripts")}
              className="p-2 rounded-xl border bg-white"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black">Script Editor</h1>
              <p className="text-xs text-gray-500">Role: {access?.role || "unknown"}</p>
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={!permissions?.edit || saving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold disabled:opacity-60"
          >
            <Save size={16} /> {saving ? "Saving..." : "Save"}
          </button>
          <span className="text-xs text-gray-400">{socketConnected ? "Live" : "Offline"}</span>
        </div>

        <div className="grid lg:grid-cols-[2fr,1fr] gap-6">
          <div className="bg-white rounded-2xl border p-6">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-2xl font-black mb-4 focus:outline-none"
              placeholder="Script title"
              disabled={!permissions?.edit}
            />
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full min-h-[420px] resize-y text-base leading-relaxed focus:outline-none"
              placeholder="Start writing..."
              disabled={!permissions?.edit}
            />
          </div>

          <aside className="space-y-6">
            <div className="bg-white rounded-2xl border p-6">
              <h2 className="text-sm font-bold text-gray-700 mb-3">Permissions</h2>
              <ul className="text-xs text-gray-500 space-y-1">
                <li>Read: {permissions?.read ? "Allowed" : "Denied"}</li>
                <li>Comment: {permissions?.comment ? "Allowed" : "Denied"}</li>
                <li>Edit: {permissions?.edit ? "Allowed" : "Denied"}</li>
                <li>Export: {permissions?.export ? "Allowed" : "Denied"}</li>
                <li>Create Share Link: {permissions?.createShareLink ? "Allowed" : "Denied"}</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border p-6">
              <h2 className="text-sm font-bold text-gray-700 mb-3">Share Link</h2>
              <div className="space-y-3">
                <select
                  value={shareRole}
                  onChange={(e) => setShareRole(e.target.value)}
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  disabled={!permissions?.createShareLink}
                >
                  {roleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleShare}
                  disabled={!permissions?.createShareLink}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold disabled:opacity-60"
                >
                  <Link2 size={16} /> Create Share Link
                </button>
              </div>
              {shareError && (
                <div className="mt-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
                  {shareError}
                </div>
              )}
              {shareResult?.url && (
                <div className="mt-3">
                  <div className="text-xs text-gray-600 mb-1">Share URL</div>
                  <div className="text-xs break-all p-2 border rounded-lg bg-gray-50">
                    {`${window.location.origin}${shareResult.url}`}
                  </div>
                  <button
                    onClick={handleCopy}
                    className="mt-2 text-xs font-bold text-purple-600"
                  >
                    Copy link
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border p-6">
              <h2 className="text-sm font-bold text-gray-700 mb-3">Export</h2>
              <div className="flex gap-3">
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="flex-1 border rounded-xl px-3 py-2 text-sm"
                >
                  {formatOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleExport}
                  disabled={!permissions?.export || exporting}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-100 text-purple-700 font-bold disabled:opacity-60"
                >
                  <Download size={16} /> {exporting ? "Exporting..." : "Export"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
