/* COPIAS DE SEGURIDAD LOCALES: se guardan solas una vez al día y antes de cualquier reemplazo o borrado de datos. */
const hasData = s => !!s && !!((s.payments || []).length || (s.transactions || []).length || (s.goals || []).length || (s.notes || []).length || (s.templates || []).length || s.balance);
const describeState = s => `${(s.payments || []).length} pagos, ${(s.transactions || []).length} movimientos, ${(s.goals || []).length} metas, ${(s.notes || []).length} notas · saldo ${money(s.balance || 0)}`;
const BackupService = {
  KEY: 'alcanza-backups', LIMITS: { auto: 3, safe: 5 },   // 3 copias diarias y 5 "antes de reemplazar"
  list() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; } },
  _save(arr) { for (;;) { try { localStorage.setItem(this.KEY, JSON.stringify(arr)); return; } catch { if (!arr.length) return; arr.pop(); } } }, // si no cabe, descarta la más vieja
  add(state, reason, kind = 'safe') {
    if (!hasData(state)) return;
    let arr = this.list(); arr.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), kind, reason, state: JSON.parse(JSON.stringify(state)) });
    const seen = { auto: 0, safe: 0 }; this._save(arr.filter(b => ++seen[b.kind] <= this.LIMITS[b.kind]));
  },
  daily(state) { const last = this.list().find(b => b.kind === 'auto'); if (!last || new Date(last.at).toDateString() !== new Date().toDateString()) this.add(state, 'Copia diaria', 'auto'); }
};
