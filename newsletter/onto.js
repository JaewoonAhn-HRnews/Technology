/* 온톨로지 화면: 개체 동시출현 연계망 */
{
  const { esc, loadAll } = window.NL;
  const $ = (s) => document.querySelector(s);
  const TCOL = { sector: "#c0392b", tech: "#1f5fae", program: "#d4881c", org: "#14805a", region: "#6a44b8" };
  let D, E, TYPES, sim, active = new Set(["sector", "tech", "program", "org", "region"]);

  function subset() {
    const days = +$("#period").value;
    if (!days) return D.articles;
    const last = D.issues[0] ? new Date(D.issues[0].date) : new Date();
    const from = new Date(last.getTime() - (days - 1) * 864e5).toISOString().slice(0, 10);
    return D.articles.filter((a) => a.date >= from);
  }

  function build() {
    const arts = subset(), minw = +$("#minw").value;
    const cnt = {}, pair = {};
    arts.forEach((a) => {
      const es = (a.ents || []).filter((id) => E[id] && active.has(E[id].type));
      es.forEach((id) => (cnt[id] = (cnt[id] || 0) + 1));
      for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) { const k = es[i] < es[j] ? es[i] + "|" + es[j] : es[j] + "|" + es[i]; pair[k] = (pair[k] || 0) + 1; }
    });
    const nodes = Object.keys(cnt).map((id) => ({ id, name: E[id].name, type: E[id].type, n: cnt[id] }));
    const links = Object.entries(pair).filter(([, w]) => w >= minw).map(([k, w]) => { const [s, t] = k.split("|"); return { source: s, target: t, w }; });
    return { arts, nodes, links };
  }

  function draw() {
    const { nodes, links } = build();
    const svg = d3.select("#graph"); svg.selectAll("*").remove();
    const W = svg.node().clientWidth, H = svg.node().clientHeight;
    if (!nodes.length) { svg.append("text").attr("x", W / 2).attr("y", H / 2).attr("text-anchor", "middle").text("표시할 개체가 없습니다"); return; }
    const g = svg.append("g");
    svg.call(d3.zoom().scaleExtent([0.4, 4]).on("zoom", (e) => g.attr("transform", e.transform)));
    const mxw = d3.max(links, (l) => l.w) || 1;
    const link = g.append("g").attr("stroke", "currentColor").attr("stroke-opacity", 0.22).style("color", "var(--muted)")
      .selectAll("line").data(links).join("line").attr("stroke-width", (l) => 0.6 + (l.w / mxw) * 5);
    const r = (n) => 5 + Math.sqrt(n.n) * 4;
    const node = g.append("g").selectAll("g").data(nodes).join("g").style("cursor", "pointer")
      .call(d3.drag().on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; }).on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }))
      .on("click", (e, d) => side(d.id));
    node.append("circle").attr("r", r).attr("fill", (d) => TCOL[d.type]).attr("stroke", "var(--surface)").attr("stroke-width", 1.5);
    node.append("text").attr("x", (d) => r(d) + 3).attr("y", 4).text((d) => d.name).style("display", (d) => (d.n >= 2 || nodes.length < 40 ? null : "none"));
    node.append("title").text((d) => `${d.name} · ${TYPES[d.type]} · 기사 ${d.n}건`);
    sim && sim.stop();
    sim = d3.forceSimulation(nodes).force("link", d3.forceLink(links).id((d) => d.id).distance(70).strength((l) => 0.2 + (l.w / mxw) * 0.6))
      .force("charge", d3.forceManyBody().strength(-160)).force("center", d3.forceCenter(W / 2, H / 2)).force("x", d3.forceX(W / 2).strength(0.06)).force("y", d3.forceY(H / 2).strength(0.08)).force("collide", d3.forceCollide().radius((d) => r(d) + 4))
      .on("tick", () => { link.attr("x1", (l) => l.source.x).attr("y1", (l) => l.source.y).attr("x2", (l) => l.target.x).attr("y2", (l) => l.target.y); node.attr("transform", (d) => `translate(${d.x},${d.y})`); });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { sim.stop(); for (let i = 0; i < 300; i++) sim.tick(); sim.on("tick")(); }
    // 상위 개체 목록
    $("#toplist").innerHTML = `<h3 style="margin-top:8px">많이 언급된 개체</h3><div class="tags">${nodes.slice().sort((a, b) => b.n - a.n).slice(0, 24).map((n) => `<span class="tag" data-ent="${n.id}" style="border-color:${TCOL[n.type]}">${esc(n.name)} ${n.n}</span>`).join("")}</div>`;
  }

  function side(id) {
    const e = E[id]; if (!e) return;
    const arts = subset().filter((a) => (a.ents || []).includes(id)).sort((a, b) => (a.date < b.date ? 1 : -1));
    const co = {}; arts.forEach((a) => (a.ents || []).forEach((x) => { if (x !== id && E[x]) co[x] = (co[x] || 0) + 1; }));
    const days = D.issues.map((x) => x.date).sort().slice(-30);
    const per = days.map((d) => arts.filter((a) => a.date === d).length), mx = Math.max(1, ...per);
    $("#side").innerHTML = `<div class="meta"><span class="sec" style="background:${TCOL[e.type]};color:#fff">${esc(TYPES[e.type])}</span></div><h2 style="font-size:20px">${esc(e.name)}</h2>
      <p class="note">언급 기사 ${arts.length}건</p>
      <div class="trend" style="height:50px">${per.map((v, i) => `<div class="col" title="${days[i]} · ${v}건"><i style="height:${(v / mx) * 46}px;background:${TCOL[e.type]}"></i></div>`).join("")}</div>
      <div><h3>함께 나온 개체</h3><div class="tags">${Object.entries(co).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([x, n]) => `<span class="tag" data-ent="${x}">${esc(E[x].name)} ${n}</span>`).join("")}</div></div>
      <div><h3>관련 기사</h3><ul style="margin:0;padding-left:18px">${arts.slice(0, 25).map((a) => `<li><a href="index.html#${a.date}">${esc(a.title_kr || a.title)}</a> <span class="src">${a.date} · ${esc(a.source)}</span></li>`).join("")}</ul></div>
      <button class="btn ghost" type="button" data-back>전체 목록으로</button>`;
  }

  function bind() {
    $("#types").innerHTML = Object.entries(TYPES).map(([k, v]) => `<button class="chip" type="button" data-type="${k}" aria-pressed="true">${esc(v)}</button>`).join("");
    $("#legend").innerHTML = Object.entries(TYPES).map(([k, v]) => `<span><i style="background:${TCOL[k]}"></i>${esc(v)}</span>`).join("") + '<span class="note">드래그·확대 가능</span>';
    $("#types").onclick = (e) => { const b = e.target.closest("[data-type]"); if (!b) return; const k = b.dataset.type; active.has(k) ? active.delete(k) : active.add(k); b.setAttribute("aria-pressed", active.has(k)); draw(); };
    $("#period").onchange = draw; $("#minw").onchange = draw;
    $("#oq").onkeydown = (e) => { if (e.key !== "Enter") return; const q = $("#oq").value.trim().toLowerCase(); const hit = Object.values(E).find((x) => x.name.toLowerCase().includes(q)); if (hit) side(hit.id); };
    document.addEventListener("click", (e) => { const t = e.target.closest("[data-ent]"); if (t) side(t.dataset.ent); if (e.target.closest("[data-back]")) { $("#side").innerHTML = '<h2>개체를 선택하세요</h2><div id="toplist"></div>'; draw(); } });
    window.addEventListener("resize", () => { clearTimeout(window.__rt); window.__rt = setTimeout(draw, 200); });
  }

  loadAll().then((data) => {
    D = data; E = Object.fromEntries(D.ents.entities.map((x) => [x.id, x])); TYPES = D.ents.types;
    $("#boot").remove(); $("#body").hidden = false; bind(); draw();
  }).catch((e) => { $("#boot").textContent = "데이터를 불러오지 못했습니다: " + e.message; });
}
