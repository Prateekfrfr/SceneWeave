import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { getSharedScriptByToken, updateSharedScriptByToken } from "../auth/api.js";
import { io } from "socket.io-client";

export default function ShareAccess() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const clientId = useMemo(() => `share-${Math.random().toString(36).slice(2)}`, []);
  const socketRef = useRef(null);
  const canEdit = Boolean(data?.access?.permissions?.edit);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const result = await getSharedScriptByToken(token);
        setData(result);
        setTitle(result?.script?.title || "");
        setContent(result?.script?.content || "");
      } catch (err) {
        setError(err?.message || "Unable to access share link");
      } finally {
        setLoading(false);
      }
    };
    if (token) load();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const socket = io(import.meta.env.VITE_API_BASE_URL || "http://localhost:5000", {
      auth: { mode: "share", token },
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join-share");
    });

    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("script-state", (payload) => {
      if (payload?.title !== undefined) setTitle(payload.title || "");
      if (payload?.content !== undefined) setContent(payload.content || "");
      if (payload?.access) setData((prev) => ({ ...prev, access: payload.access }));
    });

    socket.on("script-updated", (payload) => {
      if (payload?.clientId === clientId) return;
      if (payload?.title !== undefined) setTitle(payload.title || "");
      if (payload?.content !== undefined) setContent(payload.content || "");
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, clientId]);

  useEffect(() => {
    if (!canEdit || !token) return;
    const timeout = setTimeout(async () => {
      try {
        if (socketRef.current?.connected) {
          socketRef.current.emit("script-update", {
            title,
            content,
            clientId,
          });
        } else {
          await updateSharedScriptByToken(token, { title, content });
        }
      } catch {
        // ignore autosave errors
      }
    }, 800);

    return () => clearTimeout(timeout);
  }, [canEdit, token, title, content]);

  const handleSave = async () => {
    if (!canEdit) return;
    setSaving(true);
    try {
      const updated = await updateSharedScriptByToken(token, { title, content });
      setData((prev) => ({ ...prev, script: updated?.script || prev?.script }));
    } catch (err) {
      setError(err?.message || "Unable to save changes");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-gray-500">Loading shared script...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-4">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF2F8] p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <input
              className="text-2xl font-black w-full focus:outline-none"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canEdit}
            />
            <p className="text-xs text-gray-500">
              Role: {data?.access?.role || "viewer"} • Mode: {data?.access?.mode}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">{socketConnected ? "Live" : "Offline"}</span>
            <button
            onClick={handleSave}
            disabled={!canEdit || saving}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-purple-600 text-white disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          readOnly={!canEdit}
          className="w-full min-h-[400px] resize-none border rounded-xl p-4 text-sm leading-relaxed"
        />
      </div>
    </div>
  );
}
