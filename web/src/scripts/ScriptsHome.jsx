import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, RefreshCw } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { createScript, getMyScripts } from "../auth/api.js";

export default function ScriptsHome() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [scripts, setScripts] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const loadScripts = async () => {
    if (!session?.token) return;
    setLoading(true);
    setError("");
    try {
      const data = await getMyScripts(session.token);
      setScripts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Failed to load scripts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScripts();
  }, [session?.token]);

  const handleCreate = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setCreating(true);
    setError("");
    try {
      const created = await createScript(session.token, { title: title.trim(), content: "" });
      setTitle("");
      await loadScripts();
      if (created?._id) {
        navigate(`/home/${created._id}`);
      }
    } catch (err) {
      setError(err?.message || "Failed to create script");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF2F8] p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black">Your Scripts</h1>
            <p className="text-sm text-gray-500">Create, edit, and share with collaborators</p>
          </div>
          <button
            onClick={loadScripts}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border bg-white text-sm font-bold"
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        <div className="bg-white rounded-2xl border p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 border rounded-xl px-4 py-2 focus:outline-none"
              placeholder="New script title"
            />
            <button
              onClick={handleCreate}
              disabled={creating}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold disabled:opacity-60"
            >
              <Plus size={16} /> {creating ? "Creating..." : "Create"}
            </button>
          </div>
          {error && (
            <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
              {error}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border">
          <div className="px-6 py-4 border-b flex items-center justify-between">
            <span className="text-sm font-bold text-gray-600">Recent</span>
            <span className="text-xs text-gray-400">{scripts.length} total</span>
          </div>
          {loading ? (
            <div className="p-6 text-sm text-gray-500">Loading scripts...</div>
          ) : scripts.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">No scripts yet.</div>
          ) : (
            <ul className="divide-y">
              {scripts.map((script) => (
                <li key={script._id || script.id} className="px-6 py-4 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-gray-800">{script.title || "Untitled"}</div>
                    <div className="text-xs text-gray-400">
                      Updated {new Date(script.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/home/${script._id || script.id}`)}
                    className="px-4 py-2 rounded-xl bg-purple-100 text-purple-700 text-sm font-bold"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
