(() => {
  "use strict";

  const STORAGE_KEY = "isr-participacion-v1";
  const $ = (id) => document.getElementById(id);
  const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

  let state = load();
  let selected = new Set();
  let editingUid = null;

  // ---------- Estado ----------
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function withUids(data) {
    data.players.forEach((p) => { if (!p.uid) p.uid = uid(); });
    return data;
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.players)) return withUids(data);
      }
    } catch (e) { /* datos corruptos: se cargan los iniciales */ }
    return withUids(clone(window.INITIAL_DATA));
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  function sorted() {
    return [...state.players].sort((a, b) => (b.races - a.races) || collator.compare(a.name, b.name));
  }
  function pct(p) {
    return state.totalRaces > 0 ? Math.min(100, (p.races / state.totalRaces) * 100) : 0;
  }
  const fmtPct = (v) => v.toFixed(1).replace(".", ",") + "%";
  const today = () => new Date().toISOString().slice(0, 10);
  const minDate = (a, b) => (!a ? b : !b ? a : a < b ? a : b);
  const maxDate = (a, b) => (!a ? b : !b ? a : a > b ? a : b);
  const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "—");

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- Render ----------
  function render(flashUids = []) {
    renderStats();
    renderTable(flashUids);
    renderPicker();
  }

  function renderStats() {
    const players = state.players.length;
    const avg = players ? state.players.reduce((s, p) => s + p.races, 0) / players : 0;
    const top = sorted()[0];
    $("stats").innerHTML = `
      <div class="stat"><b>${state.totalRaces}</b><small>Carreras</small></div>
      <div class="stat"><b>${players}</b><small>Pilotos</small></div>
      <div class="stat"><b>${avg.toFixed(1).replace(".", ",")}</b><small>Media carreras</small></div>
      <div class="stat"><b title="${esc(top ? top.name : "")}">${top ? top.races : 0}</b><small>Récord</small></div>`;
  }

  function renderTable(flashUids) {
    const q = $("tableFilter").value.trim().toLowerCase();
    const list = sorted();
    const rows = list
      .map((p, i) => ({ p, pos: i + 1 }))
      .filter(({ p }) => !q || p.name.toLowerCase().includes(q) || String(p.id).includes(q));

    if (!rows.length) {
      $("tbody").innerHTML = `<tr><td colspan="7" class="empty">Ningún piloto coincide con la búsqueda.</td></tr>`;
      return;
    }
    $("tbody").innerHTML = rows.map(({ p, pos }) => {
      const v = pct(p);
      const cls = [pos <= 3 ? "p" + pos : "", flashUids.includes(p.uid) ? "flash" : ""].join(" ");
      return `<tr class="${cls}" data-uid="${p.uid}">
        <td><span class="pos"><span>${pos}</span></span></td>
        <td class="driver">${esc(p.name)}${p.id ? `<small>${esc(p.id)}</small>` : ""}</td>
        <td class="races">${p.races}</td>
        <td><div class="bar"><div class="track"><div class="fill" style="width:${v}%"></div></div><span class="pct">${fmtPct(v)}</span></div></td>
        <td class="date">${fmtDate(p.first)}</td>
        <td class="date">${fmtDate(p.last)}</td>
        <td class="act">
          <button class="btn btn-sm btn-go" data-act="plus" title="Sumar 1 carrera a este piloto">+1</button>
          <button class="btn btn-sm" data-act="edit" title="Editar">✎</button>
        </td>
      </tr>`;
    }).join("");
  }

  function renderPicker() {
    const q = $("raceFilter").value.trim().toLowerCase();
    const list = [...state.players].sort((a, b) => collator.compare(a.name, b.name));
    // Limpia selecciones de pilotos que ya no existen
    selected = new Set([...selected].filter((u) => state.players.some((p) => p.uid === u)));
    $("racePicker").innerHTML = list
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .map((p) => `<label class="${selected.has(p.uid) ? "on" : ""}">
          <input type="checkbox" value="${p.uid}" ${selected.has(p.uid) ? "checked" : ""}>
          <span class="name" title="${esc(p.name)}">${esc(p.name)}</span>
        </label>`).join("") || `<span class="hint" style="padding:8px">Sin resultados</span>`;
    $("raceCount").textContent = `${selected.size} seleccionado${selected.size === 1 ? "" : "s"}`;
  }

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg, isErr = false) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = "toast"), 3200);
  }

  // ---------- Registrar carrera ----------
  $("raceDate").value = today();
  $("raceFilter").addEventListener("input", renderPicker);
  $("racePicker").addEventListener("change", (e) => {
    if (e.target.type !== "checkbox") return;
    e.target.checked ? selected.add(e.target.value) : selected.delete(e.target.value);
    e.target.closest("label").classList.toggle("on", e.target.checked);
    $("raceCount").textContent = `${selected.size} seleccionado${selected.size === 1 ? "" : "s"}`;
  });
  $("raceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!selected.size) return toast("Selecciona al menos un piloto.", true);
    const date = $("raceDate").value || today();
    const ids = [...selected];
    state.players.forEach((p) => {
      if (selected.has(p.uid)) {
        p.races += 1;
        p.first = minDate(p.first, date);
        p.last = maxDate(p.last, date);
      }
    });
    state.totalRaces += 1;
    save();
    selected.clear();
    $("raceFilter").value = "";
    render(ids);
    toast(`🏁 Carrera del ${fmtDate(date)} registrada con ${ids.length} pilotos.`);
  });

  // ---------- Nuevo piloto ----------
  $("pFirst").value = today();
  $("playerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("pName").value.trim();
    const id = $("pId").value.trim();
    const races = Math.max(0, parseInt($("pRaces").value, 10) || 0);
    const first = $("pFirst").value || "";
    if (!name) return toast("El nombre es obligatorio.", true);
    if (state.players.some((p) => collator.compare(p.name, name) === 0) &&
        !confirm(`Ya hay un piloto llamado "${name}". ¿Añadirlo igualmente como piloto distinto?`)) return;
    if (id && state.players.some((p) => String(p.id) === id))
      return toast("Ya existe un piloto con ese ID.", true);

    const p = { uid: uid(), name, id, races, first: races ? first : "", last: races ? first : "" };
    state.players.push(p);
    if ($("pAddTotal").checked) state.totalRaces += races;
    save();
    $("playerForm").reset();
    $("pRaces").value = 1;
    $("pFirst").value = today();
    render([p.uid]);
    toast(`➕ ${name} se une a la parrilla.`);
  });

  // ---------- Acciones de tabla ----------
  $("tableFilter").addEventListener("input", () => renderTable([]));
  $("tbody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const p = state.players.find((x) => x.uid === btn.closest("tr").dataset.uid);
    if (!p) return;
    if (btn.dataset.act === "plus") {
      const date = $("raceDate").value || today();
      p.races += 1;
      p.first = minDate(p.first, date);
      p.last = maxDate(p.last, date);
      save();
      render([p.uid]);
      toast(`+1 carrera para ${p.name} (${p.races} en total).`);
    } else if (btn.dataset.act === "edit") {
      openEdit(p);
    }
  });

  // ---------- Editar ----------
  const dlg = $("editDialog");
  function openEdit(p) {
    editingUid = p.uid;
    $("eName").value = p.name;
    $("eId").value = p.id || "";
    $("eRaces").value = p.races;
    $("eFirst").value = p.first || "";
    $("eLast").value = p.last || "";
    dlg.showModal();
  }
  $("eCancel").addEventListener("click", () => dlg.close());
  $("editForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = state.players.find((x) => x.uid === editingUid);
    if (!p) return dlg.close();
    const name = $("eName").value.trim();
    if (!name) return toast("El nombre es obligatorio.", true);
    p.name = name;
    p.id = $("eId").value.trim();
    p.races = Math.max(0, parseInt($("eRaces").value, 10) || 0);
    p.first = $("eFirst").value;
    p.last = $("eLast").value;
    save();
    dlg.close();
    render([p.uid]);
    toast("Cambios guardados.");
  });
  $("eDelete").addEventListener("click", () => {
    const p = state.players.find((x) => x.uid === editingUid);
    if (!p) return dlg.close();
    if (!confirm(`¿Eliminar a ${p.name} de la parrilla?`)) return;
    state.players = state.players.filter((x) => x.uid !== p.uid);
    save();
    dlg.close();
    render();
    toast(`${p.name} eliminado.`);
  });

  // ---------- CSV ----------
  const HEADER = ["Posición", "Jugador", "ID de jugador", "Carreras", "% de participación", "Primera carrera", "Última carrera"];

  function csvCell(v) {
    const s = String(v ?? "");
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  $("exportBtn").addEventListener("click", () => {
    const lines = [HEADER.join(";")];
    sorted().forEach((p, i) => {
      lines.push([i + 1, p.name, p.id, p.races, fmtPct(pct(p)), p.first, p.last].map(csvCell).join(";"));
    });
    const blob = new Blob(["﻿" + lines.join("\n") + "\n"], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `participacion_jugadores_${today()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("⬇ CSV exportado.");
  });

  function parseCSV(text) {
    text = text.replace(/^﻿/, "");
    const firstLine = text.split(/\r?\n/)[0];
    const sep = (firstLine.match(/;/g) || []).length >= (firstLine.match(/,/g) || []).length ? ";" : ",";
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ""));
  }

  $("importFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const rows = parseCSV(await file.text());
      const head = rows.shift().map((h) => h.trim().toLowerCase());
      const col = (...names) => head.findIndex((h) => names.some((n) => h.includes(n)));
      const iName = col("jugador", "piloto", "nombre");
      const iId = head.findIndex((h) => h.startsWith("id"));
      const iRaces = col("carreras");
      const iPct = col("%", "particip");
      const iFirst = col("primera");
      const iLast = col("última", "ultima");
      if (iName < 0 || iRaces < 0) throw new Error("El CSV necesita columnas 'Jugador' y 'Carreras'.");

      let total = 0;
      const players = rows.map((r) => {
        const races = parseInt(r[iRaces], 10) || 0;
        const pctVal = iPct >= 0 ? parseFloat(String(r[iPct]).replace("%", "").replace(",", ".")) : NaN;
        if (!total && races > 0 && pctVal > 0) total = Math.round((races * 100) / pctVal);
        return {
          uid: uid(),
          name: (r[iName] || "").trim(),
          id: iId >= 0 ? (r[iId] || "").trim() : "",
          races,
          first: iFirst >= 0 ? (r[iFirst] || "").trim() : "",
          last: iLast >= 0 ? (r[iLast] || "").trim() : "",
        };
      }).filter((p) => p.name);
      if (!players.length) throw new Error("No se encontraron pilotos en el archivo.");
      total = Math.max(total, ...players.map((p) => p.races));

      if (!confirm(`Se cargarán ${players.length} pilotos (${total} carreras en total) y se reemplazarán los datos actuales. ¿Continuar?`)) return;
      state = { league: state.league, totalRaces: total, players };
      save();
      selected.clear();
      render();
      toast(`⬆ Importados ${players.length} pilotos.`);
    } catch (err) {
      toast("No se pudo importar: " + err.message, true);
    }
  });

  // ---------- Restaurar ----------
  $("resetBtn").addEventListener("click", () => {
    if (!confirm("¿Volver a los datos iniciales? Se perderán los cambios hechos en este navegador (exporta antes si quieres guardarlos).")) return;
    localStorage.removeItem(STORAGE_KEY);
    state = load();
    selected.clear();
    render();
    toast("↺ Datos iniciales restaurados.");
  });

  render();
})();
