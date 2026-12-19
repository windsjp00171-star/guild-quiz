"""題目平衡驗證：假設 4^8 種作答機率相同，算各職業的結果占比。

任一職業低於 12% 或高於 22% 就以非 0 結束（CI 會失敗）。
題目與平手順序讀 src/quiz/questions.json，和前端用同一份資料。
平手規則：(1) 主職業被選次數 (2) 最後一題選項的主職業 (3) 固定順序。
"""
from __future__ import annotations

import collections
import itertools
import json
import sys
from pathlib import Path

MIN_SHARE = 0.12
MAX_SHARE = 0.22
MAIN_POINTS = 2
SUB_POINTS = 1
DATA = Path(__file__).resolve().parent.parent / "src" / "quiz" / "questions.json"


def load() -> tuple[list[str], list[list[tuple[str, str]]]]:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    questions = [[(o["main"], o["sub"]) for o in q["options"]] for q in data["questions"]]
    return data["order"], questions


def winner(order: list[str], questions: list[list[tuple[str, str]]], answers: tuple[int, ...]) -> str:
    score: collections.Counter[str] = collections.Counter()
    mains: collections.Counter[str] = collections.Counter()
    for options, a in zip(questions, answers):
        main, sub = options[a]
        score[main] += MAIN_POINTS
        score[sub] += SUB_POINTS
        mains[main] += 1
    top = max(score.values())
    tied = [c for c in order if score[c] == top]
    if len(tied) > 1:
        most = max(mains[c] for c in tied)
        tied = [c for c in tied if mains[c] == most]
    if len(tied) > 1:
        last = questions[-1][answers[-1]][0]
        tied = [last] if last in tied else tied[:1]
    return tied[0]


def main() -> int:
    order, questions = load()
    dist = collections.Counter(
        winner(order, questions, a) for a in itertools.product(range(4), repeat=len(questions))
    )
    total = sum(dist.values())
    failed = []
    for c in order:
        share = dist[c] / total
        flag = "" if MIN_SHARE <= share <= MAX_SHARE else "  <-- 超出範圍"
        print(f"{c:<7}{share:6.1%}{flag}")
        if flag:
            failed.append(c)
    if failed:
        print(f"失敗：{', '.join(failed)} 不在 {MIN_SHARE:.0%}～{MAX_SHARE:.0%}", file=sys.stderr)
        return 1
    print("OK：所有職業都在範圍內")
    return 0


if __name__ == "__main__":
    sys.exit(main())
