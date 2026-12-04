# Субтитры к финальному ролику: тексты реплик в экранном написании + тайминги из seg/timeline.json
import json, os, re, subprocess

D = os.getcwd()
TEXT = {
    'A1': 'Знакомьтесь: это Нокс — проводник тренажёра Noxel.',
    'B1': 'Noxel — тренажёр по алгоритмам, который объясняет каждую ошибку.',
    'B2': 'Обычная викторина говорит только «неверно». А почему ученик ошибся, остаётся загадкой.',
    'B3': 'Нокс находит причину — например, ошибку на единицу в цикле — и объясняет её простыми словами.',
    'B4': 'После каждого ответа модель знаний пересчитывает, насколько освоен каждый навык.',
    'B5': 'Генератор собирает новую задачу именно под слабое место, а ответ проверяет код.',
    'B6': '18 уроков по 30 секунд: код, частая ошибка, запуск по строкам и правило.',
    'B7': '3D-мир с курсом и 225 задач, которые подстраиваются под ученика.',
    'B8': 'Всё проверено: 33 автотеста и 225 задач, запущенных в Python.',
    'B9': 'Работает в браузере и на Android.',
    'B10': 'Ошибка полезна, когда понятна её причина.',
    'C1': 'А это NexoLED — карманный тренажёр: цветной экран, два дополнительных экрана, джойстик и крестовина.',
    'C2': 'Он работает без интернета: находит причину ошибки, показывает решение по шагам, а второй экран показывает, как растут навыки.',
    'C3': 'Поддерживает казахский, русский и английский. Корпус мы спроектировали сами и напечатали на 3D-принтере.',
    'D1': 'Посмотрим вживую. Три карточки из задания кейса: выбираем ответ и подтверждаем.',
    'D2': 'Верно — Нокс радуется, а шкала навыка растёт.',
    'D3': 'А здесь ошибка. Нокс сразу называет причину — ошибку на единицу — и показывает решение по шагам.',
    'D4': 'Затем — повтор только неверных карточек, пока все ошибки не исправлены.',
    'D5': 'В банке из 225 задач у каждого неверного ответа своя подсказка, а следующая задача проверяет ту же ошибку.',
    'D6': 'Видеоуроки запоминают прогресс и фильтруются по уровням.',
    'D7': 'А учитель видит отчёт: знания по 18 темам и ошибки, которые стоит разобрать на уроке.',
    'E1': 'Noxel и NexoLED. Учимся на ошибках — и понимаем их.',
}
MAX = 84


def dur(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p],
                       capture_output=True, text=True)
    return float(r.stdout)


def chunks(s):
    if len(s) <= MAX:
        return [s]
    parts = re.split(r'(?<=[.:!?])\s+', s)
    out, cur = [], ''
    for p in parts:
        if cur and len(cur) + 1 + len(p) > MAX:
            out.append(cur)
            cur = p
        else:
            cur = (cur + ' ' + p).strip()
    out.append(cur)
    res = []
    for c in out:
        while len(c) > MAX:
            cut = max(c.rfind(', ', 0, MAX), c.rfind(' — ', 0, MAX))
            if cut < 20:
                cut = c.rfind(' ', 0, MAX)
            res.append(c[:cut + 1].strip())
            c = c[cut + 1:].strip()
        res.append(c)
    return res


def wrap(s, w=44):
    if len(s) <= w:
        return s
    mid = len(s) // 2
    left, right = s.rfind(' ', 0, mid + 6), s.find(' ', mid - 6)
    cut = left if abs(left - mid) <= abs(right - mid) or right < 0 else right
    return s[:cut] + '\n' + s[cut + 1:]


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


tl = json.load(open(os.path.join(D, 'seg', 'timeline.json')))
cues = []
for name, start in tl['vo']:
    length = dur(os.path.join(D, 'vo', name + '.mp3'))
    parts = chunks(TEXT[name])
    total = sum(len(p) for p in parts)
    t = start
    for p in parts:
        d = length * len(p) / total
        cues.append((t, t + d, p))
        t += d
with open(os.path.join(D, 'Noxel promo.srt'), 'w', encoding='utf-8') as f:
    for i, (a, b, s) in enumerate(cues, 1):
        nxt = cues[i][0] - 0.04 if i < len(cues) else b + 0.15
        f.write(f'{i}\n{ts(a)} --> {ts(min(b + 0.15, max(b, nxt)))}\n{wrap(s)}\n\n')
print(len(cues), 'субтитров')
