const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const API_V1 = `${API_BASE_URL.replace(/\/$/, "")}/api/v1`;

async function jsonFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const message = data?.error || data?.message || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

function authHeaders(idToken) {
  return {
    Authorization: `Bearer ${idToken}`,
  };
}

async function blobFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text };
    }
    const message = data?.error || data?.message || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return res.blob();
}

export async function createScript(idToken, payload) {
  return jsonFetch(`${API_V1}/scripts`, {
    method: "POST",
    headers: authHeaders(idToken),
    body: JSON.stringify(payload),
  });
}

export async function getMyScripts(idToken) {
  return jsonFetch(`${API_V1}/scripts`, {
    method: "GET",
    headers: authHeaders(idToken),
  });
}

export async function getScriptById(idToken, scriptId) {
  return jsonFetch(`${API_V1}/scripts/${scriptId}`, {
    method: "GET",
    headers: authHeaders(idToken),
  });
}

export async function updateScript(idToken, scriptId, payload) {
  return jsonFetch(`${API_V1}/scripts/${scriptId}`, {
    method: "PUT",
    headers: authHeaders(idToken),
    body: JSON.stringify(payload),
  });
}

export async function deleteScript(idToken, scriptId) {
  return jsonFetch(`${API_V1}/scripts/${scriptId}`, {
    method: "DELETE",
    headers: authHeaders(idToken),
  });
}

export async function createShareLink(idToken, scriptId, payload) {
  return jsonFetch(`${API_V1}/scripts/${scriptId}/share`, {
    method: "POST",
    headers: authHeaders(idToken),
    body: JSON.stringify(payload),
  });
}

export async function exportScript(idToken, scriptId, format) {
  return blobFetch(`${API_V1}/scripts/${scriptId}/export`, {
    method: "POST",
    headers: {
      ...authHeaders(idToken),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ format }),
  });
}

export async function getSharedScriptByToken(token) {
  return jsonFetch(`${API_BASE_URL.replace(/\/$/, "")}/share/script/${token}`, {
    method: "GET",
  });
}

export async function updateSharedScriptByToken(token, payload) {
  return jsonFetch(`${API_BASE_URL.replace(/\/$/, "")}/share/script/${token}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function logout(idToken) {
  return jsonFetch(`${API_V1}/auth/logout`, {
    method: "POST",
    headers: authHeaders(idToken),
  });
}

export async function syncScriptToRAG(idToken, scriptId) {
  return jsonFetch(`${API_V1}/rag/sync/${scriptId}`, {
    method: "POST",
    headers: authHeaders(idToken),
  });
}

export async function chatWithAgent(idToken, scriptId, message, history) {
  return jsonFetch(`${API_V1}/rag/chat/${scriptId}`, {
    method: "POST",
    headers: authHeaders(idToken),
    body: JSON.stringify({ message, history }),
  });
}

export async function autocompleteScript(idToken, scriptId, textSoFar) {
  return jsonFetch(`${API_V1}/rag/autocomplete/${scriptId}`, {
    method: "POST",
    headers: authHeaders(idToken),
    body: JSON.stringify({ text_so_far: textSoFar }),
  });
}

export async function getScriptGraph(idToken, scriptId, graphType = "full_story") {
  return jsonFetch(`${API_V1}/rag/graph/${scriptId}`, {
    method: "POST",
    headers: authHeaders(idToken),
    body: JSON.stringify({ graph_type: graphType }),
  });
}
