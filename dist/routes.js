const courseLessons = [
  {
    "number": 1,
    "id": "division-remainder",
    "slug": "division-remainder",
    "section": "Лёгкий уровень",
    "title": "Деление и остаток",
    "q": "Что выведет программа?",
    "answers": [
      "47",
      "11",
      "4.7"
    ],
    "right": 1,
    "why": "// — целые десятки, % — остаток",
    "commonWrong": "47",
    "mistake": "склеивает цифры вместо сложения",
    "steps": [
      "x = 47",
      "47 // 10 = 4 — целых десятков",
      "47 % 10 = 7 — то, что осталось",
      "4 + 7 = 11"
    ],
    "code": "x = 47\na = x // 10\nb = x % 10\nprint(a + b)",
    "math": true
  },
  {
    "number": 2,
    "id": "comparisons",
    "slug": "comparisons",
    "section": "Лёгкий уровень",
    "title": "Условия и логика",
    "q": "Что выведет программа?",
    "answers": [
      "True True",
      "True False",
      "False False"
    ],
    "right": 1,
    "why": ">= включает само число, > — нет",
    "commonWrong": "True True",
    "mistake": "думает, что > тоже включает равенство",
    "steps": [
      "x = 15",
      "15 >= 15 → True: равенство входит",
      "15 > 15 → False: нужно строго больше"
    ],
    "code": "x = 15\nprint(x >= 15, x > 15)",
    "math": true
  },
  {
    "number": 3,
    "id": "past-1",
    "slug": "variables",
    "section": "Лёгкий уровень",
    "title": "Переменные",
    "q": "Чему равны a и b?",
    "answers": [
      "2 4",
      "2 3",
      "1 3"
    ],
    "right": 1,
    "why": "Сначала считается вся правая часть",
    "commonWrong": "2 4",
    "mistake": "берёт уже новое значение a",
    "steps": [
      "a = 1, b = 2",
      "Сначала правая часть: (b, a + b) = (2, 3)",
      "Потом оба присваивания сразу",
      "a = 2, b = 3"
    ],
    "code": "a, b = 1, 2\na, b = b, a + b\nprint(a, b)",
    "math": false
  },
  {
    "number": 4,
    "id": "if-else",
    "slug": "if-else",
    "section": "Лёгкий уровень",
    "title": "if / elif / else",
    "q": "Что выведет программа?",
    "answers": [
      "B",
      "C",
      "A"
    ],
    "right": 1,
    "why": "Срабатывает первая верная ветка",
    "commonWrong": "B",
    "mistake": "выбирает лучшую ветку, а не первую верную",
    "steps": [
      "score = 90",
      "90 > 50 — верно!",
      "Выполняем эту ветку: C",
      "elif и else уже не проверяются"
    ],
    "code": "score = 90\nif score > 50:\n    print(\"C\")\nelif score > 70:\n    print(\"B\")\nelse:\n    print(\"A\")",
    "math": false
  },
  {
    "number": 5,
    "id": "past-2",
    "slug": "loops",
    "section": "Лёгкий уровень",
    "title": "Циклы for и while",
    "q": "Чему будет равно s?",
    "answers": [
      "4",
      "7",
      "10"
    ],
    "right": 1,
    "why": "range(3) — это 0, 1, 2",
    "commonWrong": "4",
    "mistake": "думает, что range начинается с 1",
    "steps": [
      "s = 10",
      "i = 0",
      "s = s - 0 = 10",
      "i = 1",
      "s = s - 1 = 9",
      "i = 2",
      "s = s - 2 = 7",
      "Цикл закончился"
    ],
    "code": "s = 10\nfor i in range(3):\n    s -= i\nprint(s)",
    "math": false
  },
  {
    "number": 6,
    "id": "arrays",
    "slug": "arrays",
    "section": "Лёгкий уровень",
    "title": "Списки",
    "q": "Что выведет программа?",
    "answers": [
      "7",
      "13",
      "17"
    ],
    "right": 2,
    "why": "Индексы списка начинаются с 0",
    "commonWrong": "7",
    "mistake": "считает индексы с единицы",
    "steps": [
      "Список из 4 элементов, индексы 0–3",
      "a[1] = 8 — второй элемент",
      "a[3] = 9 — последний",
      "8 + 9 = 17"
    ],
    "code": "a = [5, 8, 2, 9]\nprint(a[1] + a[3])",
    "math": false
  },
  {
    "number": 7,
    "id": "strings",
    "slug": "strings",
    "section": "Средний уровень",
    "title": "Строки и срезы",
    "q": "Что выведет программа?",
    "answers": [
      "choo",
      "cho",
      "sch"
    ],
    "right": 1,
    "why": "s[a:b] — от a до b, не включая b",
    "commonWrong": "choo",
    "mistake": "думает, что срез включает правую границу",
    "steps": [
      "Строка из 6 букв, индексы 0–5",
      "берём s[1] = \"c\"",
      "берём s[2] = \"h\"",
      "берём s[3] = \"o\"",
      "индекс 4 — граница, не входит"
    ],
    "code": "s = \"school\"\nprint(s[1:4])",
    "math": false
  },
  {
    "number": 8,
    "id": "functions",
    "slug": "functions",
    "section": "Средний уровень",
    "title": "Функции",
    "q": "Чему равен x снаружи?",
    "answers": [
      "8",
      "3",
      "5"
    ],
    "right": 1,
    "why": "У функции свои переменные",
    "commonWrong": "8",
    "mistake": "думает, что функция меняет внешнюю переменную",
    "steps": [
      "Снаружи x = 3",
      "Вызов add(x): внутри своя копия x = 3",
      "Меняется только x внутри функции",
      "Функция закончилась — её x исчез",
      "Снаружи x всё ещё 3"
    ],
    "code": "x = 3\ndef add(x):\n    x = x + 5\nadd(x)\nprint(x)",
    "math": false
  },
  {
    "number": 9,
    "id": "nested-loops",
    "slug": "nested-loops",
    "section": "Средний уровень",
    "title": "Цикл в цикле",
    "q": "Чему будет равно k?",
    "answers": [
      "16",
      "6",
      "10"
    ],
    "right": 1,
    "why": "Внутренний цикл зависит от i",
    "commonWrong": "16",
    "mistake": "думает, что i не меняется",
    "steps": [
      "k = 0",
      "i = 0: внутренний цикл 0 раз",
      "i = 1: внутренний цикл 1 раз",
      "i = 1, j = 0: k = 1",
      "i = 2: внутренний цикл 2 раза",
      "i = 2, j = 0: k = 2",
      "i = 2, j = 1: k = 3",
      "i = 3: внутренний цикл 3 раза",
      "i = 3, j = 0: k = 4",
      "i = 3, j = 1: k = 5",
      "i = 3, j = 2: k = 6",
      "0 + 1 + 2 + 3 = 6"
    ],
    "code": "k = 0\nfor i in range(4):\n    for j in range(i):\n        k += 1\nprint(k)",
    "math": false
  },
  {
    "number": 10,
    "id": "maximum",
    "slug": "maximum",
    "section": "Средний уровень",
    "title": "Поиск максимума",
    "q": "Сколько раз изменится максимум?",
    "answers": [
      "3",
      "2",
      "4"
    ],
    "right": 1,
    "why": "Считаем только обновления max",
    "commonWrong": "3",
    "mistake": "считает все сравнения, а не обновления",
    "steps": [
      "Список из 4 чисел",
      "Начинаем с m = 3",
      "3 > 3?",
      "8 > 3?",
      "Да! m = 8, обновлений: 1",
      "5 > 8?",
      "9 > 8?",
      "Да! m = 9, обновлений: 2",
      "max обновлялся 2 раза"
    ],
    "code": "a = [3, 8, 5, 9]\nm, n = a[0], 0\nfor v in a:\n    if v > m:\n        m, n = v, n + 1\nprint(n)",
    "math": false
  },
  {
    "number": 11,
    "id": "dictionaries",
    "slug": "dictionaries",
    "section": "Средний уровень",
    "title": "Словари",
    "q": "Чему равно len(d)?",
    "answers": [
      "3",
      "2",
      "1"
    ],
    "right": 1,
    "why": "Тот же ключ — замена, новый — добавление",
    "commonWrong": "3",
    "mistake": "думает, что замена добавляет новый ключ",
    "steps": [
      "Словарь с одним ключом",
      "Ключ \"a\" уже есть — значение заменяется",
      "Ключа \"b\" не было — добавляется",
      "Ключей 2: \"a\" и \"b\""
    ],
    "code": "d = {\"a\": 1}\nd[\"a\"] = 2\nd[\"b\"] = 5\nprint(len(d))",
    "math": false
  },
  {
    "number": 12,
    "id": "bubble-sort",
    "slug": "bubble-sort",
    "section": "Средний уровень",
    "title": "Сортировка пузырьком",
    "q": "Каким станет список после прохода?",
    "answers": [
      "[1, 2, 3, 4]",
      "[2, 3, 1, 4]",
      "[2, 4, 3, 1]"
    ],
    "right": 1,
    "why": "Один проход ставит на место только максимум",
    "commonWrong": "[1, 2, 3, 4]",
    "mistake": "думает, что хватит одного прохода",
    "steps": [
      "Один проход пузырька",
      "4 > 2?",
      "Да — меняем местами",
      "4 > 3?",
      "Да — меняем местами",
      "4 > 1?",
      "Да — меняем местами",
      "4 доехал до конца, остальное ещё не по порядку"
    ],
    "code": "a = [4, 2, 3, 1]\nfor i in range(len(a) - 1):\n    if a[i] > a[i + 1]:\n        a[i], a[i+1] = a[i+1], a[i]\nprint(a)",
    "math": false
  },
  {
    "number": 13,
    "id": "complexity",
    "slug": "complexity",
    "section": "Сложный уровень",
    "title": "Скорость алгоритма",
    "q": "n выросло с 10 до 30. Во сколько раз больше шагов?",
    "answers": [
      "3",
      "9",
      "6"
    ],
    "right": 1,
    "why": "n × n: n в 3 раза больше — шагов в 9",
    "commonWrong": "3",
    "mistake": "забывает про второй множитель",
    "steps": [
      "n = 10: 10 × 10 = 100 шагов",
      "n = 30: 30 × 30 = 900 шагов",
      "900 : 100 = 9"
    ],
    "code": "def steps(n):\n    return n * n\nprint(steps(30) // steps(10))",
    "math": true
  },
  {
    "number": 14,
    "id": "recursion",
    "slug": "recursion",
    "section": "Сложный уровень",
    "title": "Рекурсия",
    "q": "Чему равно f(4)?",
    "answers": [
      "7",
      "10",
      "4"
    ],
    "right": 1,
    "why": "Вызовы копятся, а потом сворачиваются",
    "commonWrong": "7",
    "mistake": "останавливается после первого вызова",
    "steps": [
      "f(4) ждёт f(3)",
      "f(3) ждёт f(2)",
      "f(2) ждёт f(1)",
      "f(1) ждёт f(0)",
      "f(0) = 0 — дно рекурсии",
      "f(1) = 1 + 0 = 1",
      "f(2) = 2 + 1 = 3",
      "f(3) = 3 + 3 = 6",
      "f(4) = 4 + 6 = 10",
      "4 + 3 + 2 + 1 + 0 = 10"
    ],
    "code": "def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)\nprint(f(4))",
    "math": false
  },
  {
    "number": 15,
    "id": "stack",
    "slug": "stack",
    "section": "Сложный уровень",
    "title": "Стек и очередь",
    "q": "Что окажется сверху стека?",
    "answers": [
      "3",
      "2",
      "1"
    ],
    "right": 1,
    "why": "Стек: последним пришёл — первым ушёл",
    "commonWrong": "3",
    "mistake": "снимает с начала, как в очереди",
    "steps": [
      "Пустой стек",
      "Кладём 1, 2, 3",
      "Снимаем верхний — 3",
      "Кладём 4",
      "Снимаем верхний — 4",
      "Сверху 2"
    ],
    "code": "st = []\nst.append(1); st.append(2); st.append(3)\nst.pop()\nst.append(4)\nst.pop()\nprint(st[-1])",
    "math": false
  },
  {
    "number": 16,
    "id": "two-pointers",
    "slug": "two-pointers",
    "section": "Сложный уровень",
    "title": "Два указателя",
    "q": "1 + 9 = 10 — это много. Что сдвинуть?",
    "answers": [
      "Левый вправо",
      "Правый влево"
    ],
    "right": 1,
    "why": "Много — правый влево, мало — левый вправо",
    "commonWrong": "Левый вправо",
    "mistake": "сдвигает левый — сумма только вырастет",
    "steps": [
      "Указатели на краях",
      "10 > 9 — правый влево",
      "7 < 9 — левый вправо",
      "3 + 6 = 9 — нашли"
    ],
    "code": "a = [1, 3, 4, 6, 9]\nl, r = 0, len(a) - 1\nwhile a[l] + a[r] != 9:\n    if a[l] + a[r] > 9: r -= 1\n    else: l += 1\nprint(a[l], a[r])",
    "math": false
  },
  {
    "number": 17,
    "id": "prefix-sums",
    "slug": "prefix-sums",
    "section": "Сложный уровень",
    "title": "Префиксные суммы",
    "q": "Как найти a[1] + a[2]?",
    "answers": [
      "p[3] − p[2] = 4",
      "p[3] − p[1] = 7",
      "p[2] − p[0] = 5"
    ],
    "right": 1,
    "why": "Сумма a[i..j] = p[j + 1] − p[i]",
    "commonWrong": "p[3] − p[2] = 4",
    "mistake": "ошибка на единицу в индексах",
    "steps": [
      "p[0] = 0",
      "p[1] = 0 + 2 = 2",
      "p[2] = 2 + 3 = 5",
      "p[3] = 5 + 4 = 9",
      "9 − 2 = 7 = 3 + 4"
    ],
    "code": "a = [2, 3, 4]\np = [0]\nfor v in a:\n    p.append(p[-1] + v)\nprint(p[3] - p[1])",
    "math": false
  },
  {
    "number": 18,
    "id": "search",
    "slug": "binary-search",
    "section": "Сложный уровень",
    "title": "Бинарный поиск",
    "q": "Список из 1000 чисел. Сколько проверок хватит?",
    "answers": [
      "500",
      "10",
      "100"
    ],
    "right": 1,
    "why": "Каждая проверка отбрасывает половину",
    "commonWrong": "500",
    "mistake": "делит пополам только один раз",
    "steps": [
      "1000 чисел, ищем x = 699",
      "mid = 500, идём вправо",
      "mid = 750, идём влево",
      "mid = 625, идём вправо",
      "mid = 687, идём вправо",
      "mid = 718, идём влево",
      "mid = 702, идём влево",
      "mid = 694, идём вправо",
      "mid = 698, идём вправо",
      "mid = 700, идём влево",
      "mid = 699 — нашли!",
      "1000 → 500 → … → 1 за 10 шагов"
    ],
    "code": "lo, hi, n = 1, 1000, 0\nx = 699\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    n += 1\n    if mid == x: break\n    if mid < x: lo = mid + 1\n    else: hi = mid - 1\nprint(n)",
    "math": false
  }
];
const pageRoutes = {
  "mathematics": "mathematics/",
  "learn": "learn/",
  "practice": "practice/",
  "quests": "quests/",
  "voice": "voice/",
  "leaderboard": "leaderboard/",
  "profile": "profile/",
  "division-remainder": "learn/division-remainder/",
  "comparisons": "learn/comparisons/",
  "past-1": "learn/variables/",
  "if-else": "learn/if-else/",
  "past-2": "learn/loops/",
  "arrays": "learn/arrays/",
  "strings": "learn/strings/",
  "functions": "learn/functions/",
  "nested-loops": "learn/nested-loops/",
  "maximum": "learn/maximum/",
  "dictionaries": "learn/dictionaries/",
  "bubble-sort": "learn/bubble-sort/",
  "complexity": "learn/complexity/",
  "recursion": "learn/recursion/",
  "stack": "learn/stack/",
  "two-pointers": "learn/two-pointers/",
  "prefix-sums": "learn/prefix-sums/",
  "search": "learn/binary-search/",
  "sorting": "learn/sorting/",
  "code": "practice/code/",
  "logic": "practice/logic/",
  "math": "practice/math/"
};
