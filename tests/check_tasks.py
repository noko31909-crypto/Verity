# Проверка банка задач: каждая программа запускается в Python, вывод сравнивается с ответом.
# Задачи без кода (условия, сортировки по шагам) проверяются вычислением.
# Запуск: python3 tests/check_tasks.py
import contextlib
import io
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["tasks.json", "tasks-medium.json", "tasks-hard.json"]


def run(code):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(code, {})
    return buf.getvalue()


def code_of(task):
    return task["q"].split("\n\n", 1)[1] if "\n\n" in task["q"] else None


def only_true(task, pred, space):
    return [o for o in task["options"] if all(eval(o, {}, env) == pred(env) for env in space)]


def linear(lst, x, sorted_stop=False):
    n = 0
    for v in lst:
        n += 1
        if v == x or (sorted_stop and v > x):
            break
    return n


def bubble(a, k):
    a = a[:]
    for p in range(k):
        for i in range(len(a) - 1 - p):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
    return a


def selection(a, k):
    a = a[:]
    for p in range(k):
        end = len(a) - 1 - p
        m = max(range(end + 1), key=lambda i: a[i])
        a[m], a[end] = a[end], a[m]
    return a


def insertion(a, k):
    a = a[:]
    for i in range(1, k + 1):
        j = i
        while j > 0 and a[j - 1] > a[j]:
            a[j - 1], a[j] = a[j], a[j - 1]
            j -= 1
    return a


def leap(y):
    return (y % 4 == 0 and y % 100 != 0) or y % 400 == 0


xs = [{"x": x} for x in range(-300, 300)]
xys = [{"x": x, "y": y} for x in range(-3, 12) for y in range(-3, 12)]
abcs = [{"a": a, "b": b, "c": c} for a in range(1, 9) for b in range(a, 9) for c in range(b, 12)]

SPECIAL = {
    "easy-008": lambda t: only_true(t, lambda e: 10 <= e["x"] <= 99, xs),
    "easy-058": lambda t: only_true(t, lambda e: not (2 <= e["x"] <= 8), xs),
    "easy-032": lambda t: only_true(t, lambda e: not (e["x"] > 5 or e["y"] > 5), xys),
    "easy-082": lambda t: only_true(t, lambda e: e["a"] + e["b"] > e["c"], abcs),
    "easy-057": lambda t: [o for o in t["options"] if not leap(int(o))],
    "easy-081": lambda t: ["Когда истинно ровно одно из двух"]
    if all(((a or b) and not (a and b)) == (a != b) for a in (False, True) for b in (False, True)) else [],
    "medium-005": lambda t: [run(code_of(t) + "\nprint(add(1, 2, 3))").split()[-1]],
    "medium-006": lambda t: ["print никогда не выполнится"] if run(code_of(t) + "\nadd(1, 2, 3)") == "" else [],
    "medium-009": lambda t: [str(len(run(code_of(t)).split()))],
    "medium-014": lambda t: [str(linear([15, 18, 2, 19, 18, 0, 8, 14, 19, 14], 18))],
    "medium-015": lambda t: [str(linear([3, 5, 6, 8, 11, 12, 14, 15, 17, 18], 13, True))],
    "medium-047": lambda t: [str(bubble([19, 1, 9, 7, 3, 10, 13, 15, 8, 12], 3))],
    "medium-048": lambda t: [str(selection([11, 7, 12, 14, 19, 1, 6, 18, 8, 20], 3))],
    "medium-049": lambda t: [str(insertion([15, 5, 4, 18, 12, 19, 14, 10, 8, 20], 3))],
}

problems = []
total = 0
for name in FILES:
    tasks = json.loads((ROOT / name).read_text(encoding="utf-8"))
    ids = [t["id"] for t in tasks]
    if len(set(ids)) != len(ids):
        problems.append(f"{name}: повторяются id")
    for t in tasks:
        total += 1
        err = []
        opts = t["options"]
        if len(set(opts)) != len(opts):
            err.append("варианты повторяются")
        if t["answer"] not in opts:
            err.append("ответа нет среди вариантов")
        wrong = [o for o in opts if o != t["answer"]]
        mis = t.get("misconceptions", {})
        if sorted(mis) != sorted(wrong):
            err.append("заблуждения не совпадают с неверными вариантами")
        for m in mis.values():
            if not all(m.get(k) for k in ("code", "title", "hint")):
                err.append("пустое поле в заблуждении")
            elif m["hint"].strip() == t["explain"].strip():
                err.append("подсказка повторяет объяснение")
        try:
            if t["id"] in SPECIAL:
                got = SPECIAL[t["id"]](t)
                if got != [t["answer"]]:
                    err.append(f"вычислено {got}, в ответе {t['answer']!r}")
            elif code_of(t) is None:
                err.append("нет кода и нет отдельной проверки")
            else:
                out = run(code_of(t)).strip()
                if out != t["answer"]:
                    err.append(f"Python выводит {out!r}, в ответе {t['answer']!r}")
        except Exception as e:
            err.append(f"{type(e).__name__}: {e}")
        if err:
            problems.append(f"{t['id']}: " + "; ".join(err))

for p in problems:
    print("  ✗ " + p)
print(f"{total - len(problems)} из {total} задач верны")
sys.exit(1 if problems else 0)
