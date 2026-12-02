#!/usr/bin/env python3
"""일자별 뉴스레터 JSON을 검사하고 data/index.json을 다시 만든다.

사용: python3 newsletter/scripts/add_issue.py [newsletter/data/daily/2026-12-02.json ...]
인자가 없으면 daily 폴더 전체를 검사한다. 오류가 있으면 0이 아닌 값으로 끝난다.
"""
import json, sys, re, pathlib, datetime

ROOT = pathlib.Path(__file__).resolve().parents[1]
DAILY = ROOT / "data" / "daily"
SECTORS = {"국방", "항공", "우주"}
REQ = ["id", "source", "sector", "title", "title_kr", "summary", "keywords"]
TRACK = re.compile(r"(elqTrack|informamail|utm_|sp_eh=|govdelivery\.com/accounts)", re.I)


def check(path):
    errs = []
    d = json.loads(path.read_text(encoding="utf-8"))
    if d.get("id") != path.stem or d.get("date") != path.stem:
        errs.append("id/date가 파일명과 다름")
    ids = set()
    for i, a in enumerate(d.get("articles", [])):
        for k in REQ:
            if not a.get(k):
                errs.append(f"기사 {i}: {k} 없음")
        if a.get("id") in ids:
            errs.append(f"기사 {i}: id 중복 {a.get('id')}")
        ids.add(a.get("id"))
        if not set(a.get("sector") or []) <= SECTORS:
            errs.append(f"기사 {i}: sector는 국방/항공/우주만 허용")
        if a.get("url") and TRACK.search(a["url"]):
            errs.append(f"기사 {i}: 추적 링크 금지({a['url'][:60]}…)")
        if len(a.get("summary", "")) > 600:
            errs.append(f"기사 {i}: 요약이 너무 김(600자 이하)")
    for x in d.get("insights", []):
        if x.get("sector") not in SECTORS:
            errs.append("insight sector 오류")
    return d, errs


def main():
    files = [pathlib.Path(p) for p in sys.argv[1:]] or sorted(DAILY.glob("*.json"))
    bad = False
    for f in files:
        _, errs = check(f)
        for e in errs:
            print(f"[{f.name}] {e}")
        bad |= bool(errs)
    issues = []
    for f in sorted(DAILY.glob("*.json"), reverse=True):
        d = json.loads(f.read_text(encoding="utf-8"))
        issues.append({"id": d["id"], "date": d["date"], "n": len(d.get("articles", [])), "file": f"data/daily/{f.name}"})
    (ROOT / "data" / "index.json").write_text(json.dumps({"updated": datetime.date.today().isoformat(), "issues": issues}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"index.json: {len(issues)}일, {sum(i['n'] for i in issues)}건")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
