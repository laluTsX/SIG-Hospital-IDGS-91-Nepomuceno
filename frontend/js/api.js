// ============================================================
// SIG-Hospital — Cliente HTTP para el backend Flask
// ============================================================
const Api = {
  async _handle(res) {
    let data = null;
    try { data = await res.json(); } catch (e) { /* respuesta vacía */ }
    if (!res.ok) {
      const msg = (data && data.error) ? data.error : `Error HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  },

  async get(path) {
    const res = await fetch(`${CONFIG.API_BASE_URL}${path}`);
    return this._handle(res);
  },

  async post(path, body) {
    const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    return this._handle(res);
  },

  async put(path, body) {
    const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    return this._handle(res);
  },

  async del(path) {
    const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, { method: "DELETE" });
    return this._handle(res);
  },

  // Atajos por módulo
  listar(tabla, limit) { return this.get(`/api/${tabla}${limit ? `?limit=${limit}` : ""}`); },
  crear(tabla, data) { return this.post(`/api/${tabla}`, data); },
  actualizar(tabla, id, data) { return this.put(`/api/${tabla}/${id}`, data); },
  eliminar(tabla, id) { return this.del(`/api/${tabla}/${id}`); },
};
