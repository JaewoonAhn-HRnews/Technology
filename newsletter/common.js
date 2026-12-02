/* 국방·항공·우주 뉴스레터 아카이브 — 공통 데이터 로더 */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SECTORS = ["국방", "항공", "우주"];

  async function getJSON(path) {
    const r = await fetch(path + (path.includes("?") ? "&" : "?") + "v=" + Date.now().toString().slice(0, -5), { cache: "no-cache" });
    if (!r.ok) throw new Error(path + " " + r.status);
    return r.json();
  }

  // 모든 호(일자)와 기사를 읽어 하나의 구조로 만든다
  async function loadAll(onProgress) {
    const idx = await getJSON("data/index.json");
    const ents = await getJSON("data/entities.json");
    const issues = [];
    let done = 0;
    await Promise.all(idx.issues.map((it) => getJSON(it.file).then((j) => { issues.push(j); done++; onProgress && onProgress(done, idx.issues.length); })));
    issues.sort((a, b) => (a.date < b.date ? 1 : -1));
    const articles = [];
    issues.forEach((is) => (is.articles || []).forEach((a) => { a.issue = is.id; a.date = a.date || is.date; articles.push(a); }));
    // 온톨로지 개체 태깅
    const rules = ents.entities.map((e) => {
      const parts = e.rx.split("|");
      const sec = parts.filter((p) => p.startsWith("__sector:")).map((p) => p.slice(9));
      const src = parts.filter((p) => p.startsWith("__source:")).map((p) => p.slice(9));
      const rest = parts.filter((p) => !p.startsWith("__"));
      return { e, sec, src, rx: rest.length ? new RegExp(rest.join("|"), "i") : null };
    });
    articles.forEach((a) => {
      const text = [a.title, a.title_kr, a.summary, a.topic_kr, (a.keywords || []).join(" ")].join(" ");
      a.ents = rules.filter((r) => r.sec.some((s) => (a.sector || []).includes(s)) || r.src.includes(a.source) || (r.rx && r.rx.test(text))).map((r) => r.e.id);
    });
    return { idx, issues, articles, ents };
  }

  window.NL = { esc, SECTORS, loadAll };
})();
