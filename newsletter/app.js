/* 기사 아카이브 화면 */
{
  const { esc, SECTORS, loadAll } = window.NL;
  const $ = (s) => document.querySelector(s);
  const COL = { 국방: "var(--def)", 항공: "var(--air)", 우주: "var(--spc)" };
  const S = { q: "", issue: "", src: "", sec: "", topic: "", sort: "desc", kw: "" };
  let DATA = null;

  const norm = (s) => String(s || "").toLowerCase();
  const hl = (text, q) => {
    let h = esc(text);
    if (!q) return h;
    q.split(/\s+/).filter((w) => w.length >= 1).forEach((w) => {
      const rx = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      h = h.replace(rx, (m) => `<mark>${m}</mark>`);
    });
    return h;
  };
  const secTags = (a) => (a.sector || []).map((s) => `<span class="sec ${esc(s)}">${esc(s)}</span>`).join(" ");
  const fmtDate = (d) => { const [y, m, dd] = d.split("-"); const w = "일월화수목금토"[new Date(d + "T00:00:00").getDay()]; return `${y}.${m}.${dd} (${w})`; };

  function filtered() {
    const ws = norm(S.q).split(/\s+/).filter(Boolean);
    let rows = DATA.articles.filter((a) => {
      if (S.issue && a.issue !== S.issue) return false;
      if (S.src && a.source !== S.src) return false;
      if (S.sec && !(a.sector || []).includes(S.sec)) return false;
      if (S.topic && a.topic_kr !== S.topic) return false;
      if (S.kw && !(a.keywords || []).includes(S.kw)) return false;
      if (ws.length) { const t = norm([a.title, a.title_kr, a.summary, a.topic_kr, a.source, a.digest, (a.keywords || []).join(" ")].join(" ")); if (!ws.every((w) => t.includes(w))) return false; }
      return true;
    });
    rows.sort((a, b) => (S.sort === "desc" ? (a.date < b.date ? 1 : a.date > b.date ? -1 : 0) : (a.date > b.date ? 1 : a.date < b.date ? -1 : 0)));
    return rows;
  }

  function renderList() {
    const rows = filtered();
    const q = S.q.trim();
    $("#count").textContent = `${rows.length.toLocaleString()}건${S.kw ? ` · 키워드 ‘${S.kw}’` : ""}${S.q ? ` · 검색 ‘${S.q}’` : ""}`;
    if (!rows.length) { $("#list").innerHTML = '<div class="empty">조건에 맞는 기사가 없습니다. 검색어를 줄이거나 초기화해 보세요.</div>'; return; }
    const by = {};
    rows.forEach((a) => (by[a.date] = by[a.date] || []).push(a));
    $("#list").innerHTML = Object.keys(by).sort((a, b) => (S.sort === "desc" ? (a < b ? 1 : -1) : (a > b ? 1 : -1))).map((d) => `
      <div class="day"><h3><span class="mono">${fmtDate(d)}</span><span class="n">${by[d].length}건</span></h3>
      ${by[d].map((a) => `<button class="card" type="button" data-id="${esc(a.id)}">
        <div class="meta">${secTags(a)}<span class="src">${esc(a.source)}${a.digest ? " · " + esc(a.digest) : ""}</span>${a.topic_kr ? `<span class="src">· ${esc(a.topic_kr)}</span>` : ""}${a.brief ? '<span class="brief">헤드라인 기준</span>' : ""}</div>
        <div class="t">${hl(a.title_kr || a.title, q)}</div>
        ${a.title_kr && a.title !== a.title_kr ? `<div class="o">${hl(a.title, q)}</div>` : ""}
        <div class="s">${hl(a.summary, q)}</div>
        <div class="tags">${(a.keywords || []).slice(0, 5).map((k) => `<span class="tag" data-kw="${esc(k)}">${esc(k)}</span>`).join("")}</div>
      </button>`).join("")}</div>`).join("");
  }

  function renderLatest() {
    const is = DATA.issues.find((x) => x.insights && x.insights.length) || DATA.issues[0];
    if (!is) return;
    const top = is.articles.slice(0, 6);
    $("#latest").innerHTML = `<div class="meta"><span class="sec 국방" style="background:var(--accent);color:#fff">LATEST</span><span class="mono">${fmtDate(is.date)}</span><span class="src">${is.articles.length}건 · ${(is.sources || []).map(esc).join(", ")}</span></div>
      <h2 style="font-size:20px;margin:0">${esc(is.headline || is.title)}</h2>
      ${is.key_theme ? `<p class="theme" style="margin:0">${esc(is.key_theme)}</p>` : ""}
      ${is.insights && is.insights.length ? `<div class="ins">${is.insights.map((x) => `<div class="c"><div><span class="sec ${esc(x.sector)}">${esc(x.sector)}</span></div><b>${esc(x.title)}</b><span style="font-size:13.5px;color:var(--ink-2)">${esc(x.body)}</span></div>`).join("")}</div>` : ""}
      <div><h3>이번 호 주요 기사</h3><ul style="margin:0;padding-left:18px">${top.map((a) => `<li><button class="lnk" data-id="${esc(a.id)}" type="button" style="background:none;border:0;padding:0;color:var(--accent);cursor:pointer;text-align:left;font:inherit">${esc(a.title_kr || a.title)}</button> <span class="src">${(a.sector || []).join("·")}</span></li>`).join("")}</ul></div>`;
  }

  function renderSide() {
    const A = DATA.articles;
    const srcs = new Set(A.map((a) => a.source));
    $("#kpis").innerHTML = [[DATA.issues.length, "수록 일수"], [A.length, "총 기사"], [srcs.size, "출처"], [new Set(A.flatMap((a) => a.keywords || [])).size, "키워드"]]
      .map(([v, l]) => `<div class="kpi"><div class="v">${v.toLocaleString()}</div><div class="l">${l}</div></div>`).join("");
    const cnt = Object.fromEntries(SECTORS.map((s) => [s, A.filter((a) => (a.sector || []).includes(s)).length]));
    const mx = Math.max(1, ...Object.values(cnt));
    $("#secbars").innerHTML = SECTORS.map((s) => `<div class="bar"><span>${s}</span><span class="tr"><i style="width:${(cnt[s] / mx) * 100}%;background:${COL[s]}"></i></span><span class="mono">${cnt[s]}</span></div>`).join("");
    const sc = {}; A.forEach((a) => (sc[a.source] = (sc[a.source] || 0) + 1));
    const smx = Math.max(1, ...Object.values(sc));
    $("#srcbars").innerHTML = Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar" style="grid-template-columns:120px minmax(0,1fr) 34px"><span style="font-size:12.5px">${esc(k)}</span><span class="tr"><i style="width:${(v / smx) * 100}%;background:var(--accent)"></i></span><span class="mono">${v}</span></div>`).join("");
    // 일자별 추이(최근 30일, 부문별 누적)
    const days = DATA.issues.map((x) => x.date).sort().slice(-30);
    const per = days.map((d) => { const as = A.filter((a) => a.date === d); return Object.fromEntries(SECTORS.map((s) => [s, as.filter((a) => (a.sector || [])[0] === s).length])); });
    const tmx = Math.max(1, ...per.map((p) => SECTORS.reduce((x, s) => x + p[s], 0)));
    $("#trend").innerHTML = days.map((d, i) => `<div class="col" data-issue="${d}" title="${d} · ${SECTORS.map((s) => s + " " + per[i][s]).join(", ")}">${SECTORS.map((s) => per[i][s] ? `<i style="height:${(per[i][s] / tmx) * 86}px;background:${COL[s]}"></i>` : "").join("")}</div>`).join("");
    $("#trend-x").innerHTML = days.length ? `<span>${days[0].slice(5)}</span><span>${days[days.length - 1].slice(5)}</span>` : "";
    // 키워드 구름
    const kc = {}; A.forEach((a) => (a.keywords || []).forEach((k) => (kc[k] = (kc[k] || 0) + 1)));
    const top = Object.entries(kc).sort((a, b) => b[1] - a[1]).slice(0, 36);
    const kmx = top.length ? top[0][1] : 1;
    $("#cloud").innerHTML = top.map(([k, v]) => `<button type="button" data-kw="${esc(k)}" style="font-size:${12 + (v / kmx) * 9}px">${esc(k)}</button>`).join("");
  }

  function fillFilters() {
    const A = DATA.articles;
    $("#f-issue").innerHTML = '<option value="">전체</option>' + DATA.issues.map((x) => `<option value="${x.id}">${fmtDate(x.date)} · ${x.articles.length}건</option>`).join("");
    $("#f-src").innerHTML = '<option value="">전체</option>' + [...new Set(A.map((a) => a.source))].sort().map((s) => `<option>${esc(s)}</option>`).join("");
    const tc = {}; A.forEach((a) => a.topic_kr && (tc[a.topic_kr] = (tc[a.topic_kr] || 0) + 1));
    $("#f-topic").innerHTML = '<option value="">전체</option>' + Object.entries(tc).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<option value="${esc(t)}">${esc(t)} (${n})</option>`).join("");
  }

  function openModal(id) {
    const a = DATA.articles.find((x) => x.id === id);
    if (!a) return;
    const rel = DATA.articles.filter((x) => x !== a).map((x) => [x, (x.ents || []).filter((e) => (a.ents || []).includes(e) && !e.startsWith("s-") && !e.startsWith("r-")).length + (x.keywords || []).filter((k) => (a.keywords || []).includes(k)).length * 2])
      .filter((p) => p[1] >= 2).sort((p, q) => q[1] - p[1]).slice(0, 5);
    const ko = a.url && !/google\.com\/search/.test(a.url) ? `https://translate.google.com/translate?sl=auto&tl=ko&u=${encodeURIComponent(a.url)}` : "";
    $("#mbox").innerHTML = `<button class="x" type="button" data-close>닫기 ✕</button>
      <div class="meta">${secTags(a)}<span class="src">${esc(a.source)}${a.digest ? " · " + esc(a.digest) : ""} · ${fmtDate(a.date)}</span>${a.brief ? '<span class="brief">헤드라인 기준 요약</span>' : ""}</div>
      <h2 id="m-title" style="font-size:20px;margin:0">${esc(a.title_kr || a.title)}</h2>
      <div class="o" style="color:var(--muted)">${esc(a.title)}</div>
      ${a.topic_kr ? `<div><span class="src">주제</span> ${esc(a.topic_kr)}</div>` : ""}
      <p style="margin:0">${esc(a.summary)}</p>
      <div class="tags">${(a.keywords || []).map((k) => `<span class="tag" data-kw="${esc(k)}">${esc(k)}</span>`).join("")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${a.url ? `<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${/google\.com\/search/.test(a.url) ? "원문 찾기 ↗" : "원문 기사 열기 ↗"}</a>` : ""}${ko ? `<a class="btn ghost" href="${esc(ko)}" target="_blank" rel="noopener">한국어로 보기 ↗</a>` : ""}</div>
      ${/google\.com\/search/.test(a.url || "") ? '<p class="note">Aviation Week 뉴스레터 링크에는 구독자 추적 정보가 들어 있어 저장하지 않고, 제목으로 원문을 찾는 링크를 둡니다. 일부 기사는 유료 구독(AWIN)이 필요합니다.</p>' : ""}
      ${rel.length ? `<div><h3>관련 기사</h3><div class="related">${rel.map(([x]) => `<button type="button" data-id="${esc(x.id)}">${esc(x.title_kr || x.title)} <span class="src">${x.date}</span></button>`).join("")}</div></div>` : ""}`;
    $("#modal").hidden = false;
    $("#mbox").querySelector("[data-close]").focus();
  }
  const closeModal = () => { $("#modal").hidden = true; };

  function setKw(k) { S.kw = k; S.q = ""; $("#q").value = ""; closeModal(); renderList(); $("#list").scrollIntoView({ behavior: "smooth", block: "start" }); }

  function bind() {
    let t;
    $("#q").oninput = () => { clearTimeout(t); t = setTimeout(() => { S.q = $("#q").value; S.kw = ""; renderList(); }, 200); };
    [["#f-issue", "issue"], ["#f-src", "src"], ["#f-sec", "sec"], ["#f-topic", "topic"], ["#sort", "sort"]].forEach(([id, k]) => ($(id).onchange = () => { S[k] = $(id).value; renderList(); }));
    $("#reset").onclick = () => { Object.assign(S, { q: "", issue: "", src: "", sec: "", topic: "", kw: "" }); ["#q", "#f-issue", "#f-src", "#f-sec", "#f-topic"].forEach((id) => ($(id).value = "")); renderList(); };
    document.addEventListener("click", (e) => {
      const kw = e.target.closest("[data-kw]"); if (kw) { e.stopPropagation(); return setKw(kw.dataset.kw); }
      const id = e.target.closest("[data-id]"); if (id) return openModal(id.dataset.id);
      const is = e.target.closest("[data-issue]"); if (is) { S.issue = is.dataset.issue; $("#f-issue").value = S.issue; renderList(); return; }
      if (e.target.closest("[data-close]") || e.target === $("#modal")) closeModal();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  }

  // #2026-12-01 처럼 일자를 주소로 열 수 있음
  function applyHash() { const h = location.hash.slice(1); if (/^\d{4}-\d{2}-\d{2}$/.test(h)) { S.issue = h; $("#f-issue").value = h; renderList(); } }

  loadAll((d, n) => ($("#boot").textContent = `데이터를 불러오는 중… ${d}/${n}일`)).then((D) => {
    DATA = D;
    $("#boot").remove(); $("#body").hidden = false;
    fillFilters(); renderLatest(); renderSide(); bind(); renderList(); applyHash();
    window.addEventListener("hashchange", applyHash);
  }).catch((e) => { $("#boot").textContent = "데이터를 불러오지 못했습니다: " + e.message; });
}
