// Sección "Perfiles de votantes": lee window.DATOS_PERFILES_WEB (assets/datos_perfiles.js,
// generado por actualizar_web.R a partir de la imputación GCE) y dibuja los gráficos.
window.PerfilesWeb = (function () {
  const NS = "http://www.w3.org/2000/svg";
  const D = window.DATOS_PERFILES_WEB;
  const C = { grid: "#e2e8f0", texto: "#0f172a", texto2: "#475569", ref: "#0f172a",
              neutro: "#f1f5f9", frio: "#2f6f9f", calido: "#c8581c",
              tipos: ["#2780e3", "#e8743b", "#19a979", "#b9b9b4"] };
  const VAR = Object.fromEntries(D.meta.variables.map(v => [v.id, v]));
  const nomVar = { RENTA: "Renta del hogar (euros al mes)", EDUC: "Estudios", EDAD: "Edad", GENERO: "Sexo" };
  const art = { PP: "del PP", PSOE: "del PSOE", VOX: "de VOX", FA: "del Frente Amplio" };
  const E = { region: "España", opcion: "PSOE", ref: "censo", variable: "EDAD" };

  // ---------- utilidades ----------
  const nf0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
  const nf1 = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pct = x => nf0.format(100 * x);
  const aprox = x => x >= 1e6 ? `unos ${nf1.format(x / 1e6)} millones` : `unos ${nf0.format(Math.round(x / 1000) * 1000)}`;
  const quien = j => j === "Abst" ? "quienes no votaron" : `los votantes ${art[j] || "de " + j}`;
  const Quien = j => j === "Abst" ? "Quienes no votaron" : `Votantes ${art[j] || "de " + j}`;
  const enR = r => r === "España" ? "en España" : `en ${r}`;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(p, x, y, s, a) { const t = el("text", Object.assign({ x, y }, a || {}), p); t.textContent = s; return t; }
  const tt = document.createElement("div"); tt.className = "pf-tooltip"; document.body.appendChild(tt);
  function tip(target, html) {
    target.addEventListener("mousemove", e => {
      tt.innerHTML = html; tt.style.opacity = 1;
      const w = tt.offsetWidth, h = tt.offsetHeight;
      let x = e.clientX + 14, y = e.clientY + 14;
      if (x + w > innerWidth - 8) x = e.clientX - w - 14;
      if (y + h > innerHeight - 8) y = e.clientY - h - 14;
      tt.style.left = x + "px"; tt.style.top = y + "px";
    });
    target.addEventListener("mouseleave", () => tt.style.opacity = 0);
  }
  const rgb = h => [0, 2, 4].map(i => parseInt(h.replace("#", "").substr(i, 2), 16));
  const mezcla = (a, b, t) => { const A = rgb(a), B = rgb(b); return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")"; };
  const lum = s => { const v = s.match(/\d+/g).map(Number).map(c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const tinta = fill => lum(fill) < 0.32 ? "#ffffff" : "#0f172a";
  function colIndice(ind) {
    if (!isFinite(ind) || ind <= 0) return mezcla(C.neutro, C.neutro, 0);
    const t = Math.max(-1, Math.min(1, Math.log2(ind / 100)));
    return t >= 0 ? mezcla(C.neutro, C.calido, t) : mezcla(C.neutro, C.frio, -t);
  }
  const $ = id => document.getElementById(id);

  // ---------- referencia ----------
  const refPerfil = v => E.ref === "censo" ? D.perfil[E.region].Censo[v] : D.perfil["España"][E.opcion][v];
  const nomRef = () => E.ref === "censo" ? `toda la población ${enR(E.region)}` : `${quien(E.opcion)} en toda España`;

  // ---------- cifras clave ----------
  function pintaKPI() {
    const s = D.resumen[E.region][E.opcion];
    const r = E.ref === "censo" ? D.resumen[E.region].Censo : D.resumen["España"][E.opcion];
    const comp = (x, u, umbral) => {
      if (Math.abs(x) < umbral) return `prácticamente igual que ${nomRef()}`;
      const v = u === "€" ? nf0.format(Math.round(Math.abs(x) / 10) * 10) : nf1.format(Math.abs(x));
      return `${v} ${u} ${x > 0 ? "más" : "menos"} que ${nomRef()}`;
    };
    const k = [
      [E.opcion === "Abst" ? "Personas que no votaron" : "Votos", aprox(s.votos), `${nf1.format(s.pct_censo)} % del censo`],
      ["Edad media", Math.round(s.edad_media) + " años", comp(s.edad_media - r.edad_media, "años", 0.5)],
      ["Renta media del hogar", nf0.format(Math.round(s.renta_media / 10) * 10) + " €/mes", comp(s.renta_media - r.renta_media, "€", 25)],
      ["Con estudios universitarios", Math.round(s.pct_superiores) + " %", comp(s.pct_superiores - r.pct_superiores, "puntos", 0.5)],
      ["Mujeres", Math.round(s.pct_mujeres) + " %", comp(s.pct_mujeres - r.pct_mujeres, "puntos", 0.5)]
    ];
    $("pf-kpis").innerHTML = k.map(([a, b, c]) =>
      `<div class="kpi-card" style="border-top-color:${D.meta.colores[E.opcion]}"><div class="kpi-label">${a}</div><div class="kpi-value">${b}</div><div class="kpi-note">${c}</div></div>`).join("");
  }

  // ---------- perfil: cuatro paneles de barras ----------
  function pintaPerfil() {
    const col = D.meta.colores[E.opcion];
    $("pf-titulo-perfil").textContent = `¿Cómo son ${quien(E.opcion)} ${enR(E.region)}?`;
    $("pf-leyenda").innerHTML =
      `<span><span class="pf-sw" style="background:${col}"></span>${Quien(E.opcion)}</span>` +
      `<span><span class="pf-tick"></span>${cap(nomRef())}</span>`;
    const cont = $("pf-perfil"); cont.innerHTML = "";
    ["EDAD", "EDUC", "RENTA", "GENERO"].forEach(id => {
      const v = VAR[id], p = D.perfil[E.region][E.opcion][id], r = refPerfil(id);
      const div = document.createElement("div"); div.className = "pf-panel";
      div.innerHTML = `<h4>${nomVar[id]}</h4>`; cont.appendChild(div);
      const W = 540, lab = 170, padR = 60, fila = 26, H = v.cats.length * fila + 22;
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", style: `max-width:${W}px`, role: "img", "aria-label": nomVar[id] }, div);
      const mx = Math.max(...p, ...r) * 1.08, x = val => lab + (W - lab - padR) * val / mx;
      const pasos = mx > .6 ? [0, .2, .4, .6, .8] : mx > .3 ? [0, .1, .2, .3, .4, .5] : [0, .05, .1, .15, .2, .25, .3];
      pasos.filter(t => t <= mx).forEach(t => {
        el("line", { x1: x(t), x2: x(t), y1: 0, y2: H - 18, stroke: C.grid }, svg);
        txt(svg, x(t), H - 4, pct(t) + " %", { "text-anchor": "middle", "font-size": 10.5, fill: C.texto2 });
      });
      v.cats.forEach((c, k) => {
        const y = k * fila + 4, bh = 14, w = Math.max(0, x(p[k]) - lab);
        txt(svg, lab - 8, y + bh - 3, c, { "text-anchor": "end", "font-size": 12, fill: C.texto });
        el("path", { d: `M${lab},${y} h${Math.max(0, w - 4)} a4,4 0 0 1 4,4 v${bh - 8} a4,4 0 0 1 -4,4 h${-Math.max(0, w - 4)} z`, fill: col }, svg);
        el("line", { x1: x(r[k]), x2: x(r[k]), y1: y - 3, y2: y + bh + 3, stroke: C.ref, "stroke-width": 2 }, svg);
        txt(svg, Math.max(x(p[k]), x(r[k])) + 6, y + bh - 3, `${pct(p[k])} %`, { "font-size": 12, fill: C.texto });
        const hit = el("rect", { x: 0, y: y - 5, width: W, height: fila, fill: "transparent" }, svg);
        tip(hit, `<b>${c}</b><br>${Quien(E.opcion)}: ${pct(p[k])} %<br>${cap(nomRef())}: ${pct(r[k])} %`);
      });
    });
  }

  // ---------- perfiles característicos ----------
  function pintaTipos() {
    const t = D.retratos[E.region][E.opcion], cont = $("pf-tipos");
    $("pf-titulo-tipos").textContent = `Perfiles característicos de ${quien(E.opcion)} ${enR(E.region)}`;
    if (!t || !t.disponible) {
      cont.innerHTML = `<div class="pf-aviso">La encuesta no tiene entrevistas suficientes para distinguir perfiles de ${quien(E.opcion)} ${enR(E.region)}. No significa que todos sean iguales, sino que con estos datos no se pueden separar con fiabilidad. El retrato general de arriba sí está disponible.</div>`;
      return;
    }
    const todos = t.tipos.map((x, k) => Object.assign({}, x, { c: C.tipos[k] }))
      .concat(t.mixto ? [Object.assign({}, t.mixto, { c: C.tipos[3], mixto: true })] : []);
    const unidad = E.opcion === "Abst" ? "personas" : "votos";
    let html = `<p>${cap(quien(E.opcion))} ${enR(E.region)} pueden agruparse en ${t.tipos.length} perfiles que se parecen entre sí por edad, estudios, renta y sexo${t.mixto ? ", más un grupo de perfil mixto que no encaja claramente en ninguno" : ""}.</p>`;
    html += `<div class="pf-barra">` + todos.map(x => `<div style="width:${x.pct}%;background:${x.c};color:${tinta(mezcla(x.c, x.c, 0))}">${x.pct >= 7 ? Math.round(x.pct) + " %" : ""}</div>`).join("") + `</div>`;
    html += `<div class="pf-tipos-grid">` + todos.map(x => `
      <div class="pf-tipo${x.mixto ? " pf-mixto" : ""}" style="border-top-color:${x.c}">
        <div class="pf-pct">${Math.round(x.pct)} % <small>${aprox(x.votos)} ${unidad}</small></div>
        <h4>${x.mixto ? "Perfil mixto" : x.titulo}</h4>
        <div class="pf-det">${x.mixto ? "No encajan claramente en ninguno de los perfiles anteriores" : cap(x.detalle)}</div>
        <dl>
          <dt>Edad media</dt><dd>${Math.round(x.edad)} años</dd>
          <dt>Renta media del hogar</dt><dd>${nf0.format(Math.round(x.renta / 10) * 10)} €</dd>
          <dt>Con estudios universitarios</dt><dd>${Math.round(x.univ)} %</dd>
          <dt>Mujeres</dt><dd>${Math.round(x.mujeres)} %</dd>
        </dl>
      </div>`).join("") + `</div>`;
    cont.innerHTML = html;
  }

  // ---------- comparación entre comunidades ----------
  function pintaCompara() {
    const v = E.variable, cats = VAR[v].cats;
    $("pf-titulo-compara").textContent = `${Quien(E.opcion)} por comunidad: ${nomVar[v].toLowerCase()}`;
    $("pf-leyenda-compara").innerHTML = [["Pesa mucho menos", 50], ["Menos", 71], ["Igual", 100], ["Más", 141], ["Pesa mucho más", 200]]
      .map(([s, p]) => `<span><span class="pf-sw" style="background:${colIndice(p)};border:1px solid #cbd5e1"></span>${s}</span>`).join("");
    const cont = $("pf-compara"); cont.innerHTML = "";
    const labW = 230, cw = v === "GENERO" ? 110 : 100, ch = 26, top = 30;
    const W = labW + cats.length * cw + 4, H = top + D.meta.regiones.length * ch + 4;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, style: `max-width:${W}px;width:100%` }, cont);
    cats.forEach((c, k) => txt(svg, labW + k * cw + cw / 2, top - 10,
      c.replace("Secundaria ", "Sec. ").replace(" etapa", "").replace("Primaria o menos", "≤ Primaria"),
      { "text-anchor": "middle", "font-size": 11, fill: C.texto2 }));
    D.meta.regiones.forEach((r, i) => {
      const y = top + i * ch, p = D.perfil[r][E.opcion][v], ref = D.perfil[r].Censo[v];
      const g = el("g", { style: "cursor:pointer" }, svg);
      if (r === E.region) el("rect", { x: 0, y: y + 1, width: labW - 8, height: ch - 2, rx: 4, fill: C.neutro }, g);
      txt(g, 8, y + ch / 2 + 4, r, { "font-size": 12.5, "font-weight": r === E.region ? 700 : 500, fill: C.texto });
      g.addEventListener("click", () => { E.region = r; pinta(); window.scrollTo({ top: 0, behavior: "smooth" }); });
      cats.forEach((c, k) => {
        const ind = ref[k] > 0 ? 100 * p[k] / ref[k] : NaN, fill = colIndice(ind);
        const gc = el("g", {}, svg);
        el("rect", { x: labW + k * cw + 1, y: y + 1, width: cw - 2, height: ch - 2, rx: 3, fill }, gc);
        txt(gc, labW + k * cw + cw / 2, y + ch / 2 + 4, pct(p[k]) + " %", { "text-anchor": "middle", "font-size": 12, fill: tinta(fill) });
        tip(gc, `<b>${r}</b> · ${c}<br>${Quien(E.opcion)}: ${pct(p[k])} %<br>Toda la población: ${pct(ref[k])} %`);
      });
    });
  }

  // ---------- controles y arranque ----------
  function pinta() {
    $("pf-region").value = E.region;
    document.querySelectorAll("#pf-opciones button").forEach(b => b.classList.toggle("on", b.dataset.j === E.opcion));
    document.querySelectorAll("#pf-ref button").forEach(b => b.classList.toggle("on", b.dataset.k === E.ref));
    pintaKPI(); pintaPerfil(); pintaTipos(); pintaCompara();
  }
  function init() {
    const sel = $("pf-region");
    D.meta.regiones.forEach(r => { const o = document.createElement("option"); o.value = r; o.textContent = r; sel.appendChild(o); });
    sel.addEventListener("change", () => { E.region = sel.value; pinta(); });
    const segO = $("pf-opciones");
    D.meta.opciones.forEach(j => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.j = j;
      b.innerHTML = `<span class="pf-dot" style="background:${D.meta.colores[j]}"></span>${j === "Abst" ? "No votaron" : D.meta.nombres_opcion[j]}`;
      b.addEventListener("click", () => { E.opcion = j; pinta(); }); segO.appendChild(b);
    });
    const segR = $("pf-ref");
    [["censo", "Toda la población"], ["espana", "El mismo partido en España"]].forEach(([k, s]) => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = s;
      b.addEventListener("click", () => { E.ref = k; pinta(); }); segR.appendChild(b);
    });
    const sv = $("pf-variable");
    ["EDAD", "EDUC", "RENTA", "GENERO"].forEach(v => { const o = document.createElement("option"); o.value = v; o.textContent = nomVar[v]; sv.appendChild(o); });
    sv.value = E.variable;
    sv.addEventListener("change", () => { E.variable = sv.value; pintaCompara(); });
    const u = $("pf-umbral"); if (u) u.textContent = pct(D.meta.umbral) + " %";
    const f = $("pf-fecha"); if (f) f.textContent = D.meta.fecha;
    pinta();
  }
  return { init };
})();
