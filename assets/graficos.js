// Renderizado compartido de gráficos Plotly a partir de assets/datos_web.json
window.MovilidadWeb = (function () {
  const cfg = { displayModeBar: false, responsive: true };

  function buildAnnotations(cols, filas, texto, fontSize) {
    const ann = [];
    for (let j = 0; j < cols.length; j++) {
      for (let i = 0; i < filas.length; i++) {
        const val = texto[i][j];
        if (!val) continue;
        ann.push({
          x: cols[j],
          y: filas[i],
          text: val,
          showarrow: false,
          font: { size: fontSize || 11, color: "#0f172a" }
        });
      }
    }
    return ann;
  }

  function renderHeatmap(divId, hm, titleText, highColor, opts) {
    const o = opts || {};
    const trace = {
      x: hm.cols,
      y: hm.filas,
      z: hm.z,
      text: hm.hover,
      hoverinfo: "text",
      type: "heatmap",
      colorscale: [[0, "#FFFFFF"], [1, highColor || hm.color_high || "#B2182B"]],
      colorbar: { title: "%", ticksuffix: "%" },
      xgap: 1.2,
      ygap: 1.2
    };
    const layout = {
      title: {
        text: titleText || hm.titulo,
        y: 0.98,
        yref: "container",
        yanchor: "top",
        x: 0.01,
        xanchor: "left",
        font: { size: 15, color: "#0f172a" }
      },
      annotations: buildAnnotations(hm.cols, hm.filas, hm.texto, o.fontSize || 11),
      xaxis: {
        title: { text: o.xTitle || hm.x_title || "Destino 29N (2026)", standoff: 10 },
        side: "top",
        tickangle: -40
      },
      yaxis: {
        title: o.yTitle !== undefined ? o.yTitle : "Origen 23J (2023)",
        autorange: "reversed",
        ticks: ""
      },
      margin: { l: o.marginLeft || 165, r: 40, t: o.marginTop || 190, b: 30 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    };
    Plotly.react(divId, [trace], layout, cfg);
  }

  function renderSankey(divId, sk, territorio) {
    if (!sk || !sk.source || sk.source.length === 0) {
      Plotly.react(divId, [], {
        title: "Sin cambios de voto ≥ 0,5% en " + territorio
      }, cfg);
      return;
    }
    const trace = {
      type: "sankey",
      arrangement: "snap",
      node: {
        label: sk.labels,
        color: sk.node_colors,
        pad: 16,
        thickness: 20,
        line: { color: "#ffffff", width: 0.8 },
        hovertemplate: "%{label}<br>Total en flujos mostrados: %{value:.2f}%<extra></extra>"
      },
      link: {
        source: sk.source,
        target: sk.target,
        value: sk.value,
        color: sk.link_colors,
        label: sk.link_labels,
        hovertemplate: "%{label}<extra></extra>"
      }
    };
    const layout = {
      title: { text: "Diagrama Sankey (cambios ≥ 0,5% del electorado) — " + territorio, font: { size: 15 } },
      font: { size: 12 },
      margin: { l: 15, r: 15, t: 55, b: 20 },
      paper_bgcolor: "rgba(0,0,0,0)"
    };
    Plotly.react(divId, [trace], layout, cfg);
  }

  function renderTopBars(divId, top, territorio) {
    const trace = {
      x: top.pct,
      y: top.pares,
      type: "bar",
      orientation: "h",
      marker: { color: top.colors },
      text: top.pct.map(function (v) { return v.toFixed(2) + "%"; }),
      textposition: "outside",
      hovertemplate: "<b>%{y}</b><br>%{x:.2f}% del electorado<extra></extra>"
    };
    const layout = {
      title: {
        text: "Mayores trasvases de voto — " + territorio,
        y: 0.98,
        yref: "container",
        yanchor: "top",
        x: 0.01,
        xanchor: "left",
        font: { size: 15, color: "#0f172a" }
      },
      xaxis: { title: "% del electorado total", rangemode: "tozero", ticksuffix: "%" },
      yaxis: { title: "", automargin: true },
      margin: { l: 250, r: 70, t: 55, b: 50 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)"
    };
    Plotly.react(divId, [trace], layout, cfg);
  }

  function renderTopCcaaGrid(containerId, data, topN) {
    const host = document.getElementById(containerId);
    if (!host) return;

    const n = topN || 5;
    const items = data.territorios_lista.filter(function (t) { return Number(t.CCAA_CIS) !== 0; });

    let maxPct = 0;
    items.forEach(function (t) {
      const d = data.territorios[String(t.CCAA_CIS)];
      if (!d || !d.top || !d.top.pct) return;
      const slice = d.top.pct.slice(-n);
      slice.forEach(function (v) { if (v > maxPct) maxPct = v; });
    });
    if (maxPct <= 0) maxPct = 1;

    host.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "ccaa-grid";

    items.forEach(function (t) {
      const d = data.territorios[String(t.CCAA_CIS)];
      if (!d || !d.top) return;

      const card = document.createElement("div");
      card.className = "ccaa-card";

      const title = document.createElement("div");
      title.className = "ccaa-card-title";
      title.textContent = d.territorio;
      card.appendChild(title);

      const total = d.top.pares.length;
      const start = Math.max(0, total - n);
      for (let i = total - 1; i >= start; i--) {
        const par = d.top.pares[i];
        const pct = d.top.pct[i];
        const col = d.top.colors[i] || "#64748b";
        const widthPct = Math.max(2, (pct / maxPct) * 100);

        const row = document.createElement("div");
        row.className = "ccaa-bar-row";
        row.title = par + ": " + pct.toFixed(2).replace(".", ",") + "% del electorado";

        const header = document.createElement("div");
        header.className = "ccaa-bar-header";

        const lbl = document.createElement("span");
        lbl.className = "ccaa-bar-label";
        lbl.textContent = par;

        const val = document.createElement("span");
        val.className = "ccaa-bar-val";
        val.textContent = pct.toFixed(2).replace(".", ",") + "%";

        header.appendChild(lbl);
        header.appendChild(val);

        const track = document.createElement("div");
        track.className = "ccaa-bar-track";

        const fill = document.createElement("div");
        fill.className = "ccaa-bar-fill";
        fill.style.width = widthPct.toFixed(1) + "%";
        fill.style.backgroundColor = col;

        track.appendChild(fill);
        row.appendChild(header);
        row.appendChild(track);
        card.appendChild(row);
      }

      grid.appendChild(card);
    });

    host.appendChild(grid);
  }

  function bindTabResize(chartIds) {
    document.addEventListener("shown.bs.tab", function () {
      chartIds.forEach(function (id) {
        const el = document.getElementById(id);
        if (el && el.offsetParent !== null) {
          Plotly.Plots.resize(el);
        }
      });
    });
  }

  function fillKPIs(d) {
    const set = function (id, txt) {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    set("kpi-censo", d.kpis.censo_2026);
    set("kpi-var-censo", d.kpis.var_censo + " vs. 23J");
    set("kpi-part", d.kpis.participacion);
    set("kpi-perm", d.kpis.permanencia);
    set("kpi-mayor-pct", d.kpis.mayor_trasvase_pct);
    set("kpi-mayor-par", d.kpis.mayor_trasvase);
  }

  function getData() {
    if (!window.DATOS_MOVILIDAD_WEB) {
      throw new Error("No se encontraron los datos en window.DATOS_MOVILIDAD_WEB");
    }
    return window.DATOS_MOVILIDAD_WEB;
  }

  return {
    getData: getData,
    fillKPIs: fillKPIs,
    renderHeatmap: renderHeatmap,
    renderSankey: renderSankey,
    renderTopBars: renderTopBars,
    renderTopCcaaGrid: renderTopCcaaGrid,
    bindTabResize: bindTabResize
  };
})();
