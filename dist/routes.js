const courseLessons = [
  {
    "number": 1,
    "id": "order-of-operations",
    "slug": "order-of-operations",
    "section": "Математика",
    "title": "Порядок действий",
    "q": "2 + 3 × 4 = ?",
    "answers": [
      "20",
      "14",
      "24"
    ],
    "right": 1,
    "why": "Сначала × и :, потом + и −",
    "steps": [
      "Сначала умножение: 3 × 4",
      "3 × 4 = 12",
      "Теперь сложение: 2 + 12 = 14"
    ]
  },
  {
    "number": 2,
    "id": "division-remainder",
    "slug": "division-remainder",
    "section": "Математика",
    "title": "Деление с остатком",
    "q": "Какой остаток у 17 : 5?",
    "answers": [
      "3",
      "4",
      "2"
    ],
    "right": 2,
    "why": "Остаток — то, что не вошло в полные группы",
    "steps": [
      "Раскладываем 17 кружков по 5",
      "Полных групп 3 — это частное",
      "Остались 2 — это остаток"
    ]
  },
  {
    "number": 3,
    "id": "comparisons",
    "slug": "comparisons",
    "section": "Математика",
    "title": "Сравнения",
    "q": "Зачёт при балле ≥ 70. У ученика 70. Что он получит?",
    "answers": [
      "Незачёт",
      "Зачёт"
    ],
    "right": 1,
    "why": "≥ включает само число",
    "steps": [
      "≥ читается «больше или равно»",
      "69 ≥ 70 — неверно",
      "70 ≥ 70 — верно, 71 тоже"
    ]
  },
  {
    "number": 4,
    "id": "command-order",
    "slug": "command-order",
    "section": "Первые алгоритмы",
    "title": "Порядок команд",
    "q": "Возьми 4, умножь на 2, прибавь 3. Сколько?",
    "answers": [
      "14",
      "11",
      "9"
    ],
    "right": 1,
    "why": "Команды выполняются строго по порядку",
    "steps": [
      "Команды идут сверху вниз",
      "Сначала 4 × 2 = 8",
      "Потом 8 + 3 = 11"
    ]
  },
  {
    "number": 5,
    "id": "past-1",
    "slug": "variables",
    "section": "Первые алгоритмы",
    "title": "Переменные",
    "q": "x = 3, затем x = x + 2. Чему равно x?",
    "answers": [
      "3",
      "5",
      "6"
    ],
    "right": 1,
    "why": "x = x + 2 записывает в x новое значение",
    "steps": [
      "x = 3: кладём 3 в коробку x",
      "Справа считаем x + 2 = 3 + 2 = 5",
      "Кладём 5 обратно в x. Старое 3 стёрто"
    ]
  },
  {
    "number": 6,
    "id": "if-else",
    "slug": "if-else",
    "section": "Первые алгоритмы",
    "title": "Если / иначе",
    "q": "x = 8. Если x > 5, выведи «А», иначе «Б». Что выведет?",
    "answers": [
      "А и Б",
      "Б",
      "А"
    ],
    "right": 2,
    "why": "Выполняется только одна ветка",
    "steps": [
      "Проверяем условие: 8 > 5?",
      "Верно — идём в ветку «если»: «А»",
      "Ветка «иначе» пропускается"
    ]
  },
  {
    "number": 7,
    "id": "boolean-logic",
    "slug": "boolean-logic",
    "section": "Первые алгоритмы",
    "title": "И, ИЛИ, НЕ",
    "q": "x = 12. Верно ли, что x > 3 И x < 10?",
    "answers": [
      "Да",
      "Нет"
    ],
    "right": 1,
    "why": "Для И нужны оба условия, для ИЛИ хватит одного",
    "steps": [
      "x > 3: 12 > 3 — верно",
      "x < 10: 12 < 10 — неверно",
      "И требует оба условия, значит, «Нет»"
    ]
  },
  {
    "number": 8,
    "id": "past-2",
    "slug": "loops",
    "section": "Циклы",
    "title": "Повторить N раз",
    "q": "Повторить 4 раза: подать сигнал. Сколько сигналов?",
    "answers": [
      "1",
      "3",
      "4"
    ],
    "right": 2,
    "why": "Повторить N раз — тело выполнится ровно N раз",
    "steps": [
      "Считаем каждый повтор",
      "4 повтора — 4 сигнала"
    ]
  },
  {
    "number": 9,
    "id": "counted-loops",
    "slug": "counted-loops",
    "section": "Циклы",
    "title": "Цикл со счётчиком",
    "q": "Для i от 2 до 5 включительно: подать сигнал. Сколько сигналов?",
    "answers": [
      "3",
      "5",
      "4"
    ],
    "right": 2,
    "why": "От a до b включительно: b − a + 1 шагов",
    "steps": [
      "i пробегает 2, 3, 4, 5",
      "5 − 2 + 1 = 4 значения"
    ]
  },
  {
    "number": 10,
    "id": "loop-sum",
    "slug": "loop-sum",
    "section": "Циклы",
    "title": "Сумма в цикле",
    "q": "s = 0. Для i от 1 до 4 включительно: s = s + i. Чему равно s?",
    "answers": [
      "4",
      "10",
      "6"
    ],
    "right": 1,
    "why": "s копит сумму всех шагов",
    "steps": [
      "Каждый шаг добавляет i к s",
      "1 + 2 + 3 + 4 = 10"
    ]
  },
  {
    "number": 11,
    "id": "while-loop",
    "slug": "while-loop",
    "section": "Циклы",
    "title": "Цикл «пока»",
    "q": "x = 1. Пока x < 10: x = x × 2. Чему равно x в конце?",
    "answers": [
      "8",
      "16",
      "10"
    ],
    "right": 1,
    "why": "Цикл проверяет условие перед каждым шагом",
    "steps": [
      "Удваиваем, пока x < 10",
      "16 < 10? Нет — стоп. x = 16"
    ]
  },
  {
    "number": 12,
    "id": "arrays",
    "slug": "arrays",
    "section": "Списки",
    "title": "Номера элементов",
    "q": "Список: 7, 4, 9. Счёт идёт с нуля. Какой элемент под номером 1?",
    "answers": [
      "7",
      "9",
      "4"
    ],
    "right": 2,
    "why": "Первый элемент имеет номер 0",
    "steps": [
      "Номера начинаются с нуля",
      "Номер 0 — это 7, номер 1 — это 4"
    ]
  },
  {
    "number": 13,
    "id": "maximum",
    "slug": "maximum",
    "section": "Списки",
    "title": "Поиск максимума",
    "q": "Список: 3, 8, 5, 9. Начинаем с max = 3. Сколько раз max изменится?",
    "answers": [
      "3",
      "2",
      "4"
    ],
    "right": 1,
    "why": "Считаем только обновления max",
    "steps": [
      "8 > 3 — max = 8 (1 раз)",
      "5 > 8? Нет — max не меняется",
      "9 > 8 — max = 9 (2 раза)"
    ]
  },
  {
    "number": 14,
    "id": "linear-search",
    "slug": "linear-search",
    "section": "Списки",
    "title": "Линейный поиск",
    "q": "Список: 6, 2, 9, 4. Ищем 9 по порядку. Сколько элементов проверим?",
    "answers": [
      "4",
      "3",
      "2"
    ],
    "right": 1,
    "why": "Нашли — сразу останавливаемся",
    "steps": [
      "Проверяем по одному: 6, 2…",
      "9 найдено на третьей проверке. Стоп"
    ]
  },
  {
    "number": 15,
    "id": "nested-loops",
    "slug": "nested-loops",
    "section": "Сложные алгоритмы",
    "title": "Цикл внутри цикла",
    "q": "Повторить 3 раза: (повторить 2 раза: подать сигнал). Сколько сигналов?",
    "answers": [
      "5",
      "6",
      "9"
    ],
    "right": 1,
    "why": "Вложенные циклы умножают число шагов",
    "steps": [
      "Каждый внешний повтор — 2 сигнала",
      "3 × 2 = 6, а не 3 + 2"
    ]
  },
  {
    "number": 16,
    "id": "bubble-sort",
    "slug": "bubble-sort",
    "section": "Сложные алгоритмы",
    "title": "Сортировка пузырьком",
    "q": "Список: 3, 2, 1. Каким он станет после первого прохода?",
    "answers": [
      "1, 2, 3",
      "2, 1, 3",
      "3, 2, 1"
    ],
    "right": 1,
    "why": "Один проход ставит на место только самый большой",
    "steps": [
      "Сравниваем 3 и 2 — меняем",
      "Сравниваем 3 и 1 — меняем",
      "Проход закончен: 2, 1, 3"
    ]
  },
  {
    "number": 17,
    "id": "complexity",
    "slug": "complexity",
    "section": "Сложные алгоритмы",
    "title": "Скорость алгоритма",
    "q": "Для n чисел нужно n × n шагов. Список стал вдвое длиннее. Во сколько раз больше шагов?",
    "answers": [
      "В 2 раза",
      "В 4 раза",
      "В 8 раз"
    ],
    "right": 1,
    "why": "n × n: вдвое больше n — вчетверо больше шагов",
    "steps": [
      "n = 3: 3 × 3 = 9 шагов",
      "n = 6: 6 × 6 = 36 шагов",
      "36 : 9 = 4 — в 4 раза"
    ]
  },
  {
    "number": 18,
    "id": "search",
    "slug": "binary-search",
    "section": "Сложные алгоритмы",
    "title": "Бинарный поиск",
    "q": "В отсортированном списке 7 чисел. Сколько проверок хватит, чтобы найти любое?",
    "answers": [
      "7",
      "4",
      "3"
    ],
    "right": 2,
    "why": "Каждая проверка отбрасывает половину",
    "steps": [
      "Ищем 30. Проверка 1: середина — 15",
      "Проверка 2: середина правой части — 27",
      "Проверка 3: остался 30. Найдено"
    ]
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
  "order-of-operations": "learn/order-of-operations/",
  "division-remainder": "learn/division-remainder/",
  "comparisons": "learn/comparisons/",
  "command-order": "learn/command-order/",
  "past-1": "learn/variables/",
  "if-else": "learn/if-else/",
  "boolean-logic": "learn/boolean-logic/",
  "past-2": "learn/loops/",
  "counted-loops": "learn/counted-loops/",
  "loop-sum": "learn/loop-sum/",
  "while-loop": "learn/while-loop/",
  "arrays": "learn/arrays/",
  "maximum": "learn/maximum/",
  "linear-search": "learn/linear-search/",
  "nested-loops": "learn/nested-loops/",
  "bubble-sort": "learn/bubble-sort/",
  "complexity": "learn/complexity/",
  "search": "learn/binary-search/",
  "sorting": "learn/sorting/",
  "code": "practice/code/",
  "logic": "practice/logic/",
  "math": "practice/math/"
};
