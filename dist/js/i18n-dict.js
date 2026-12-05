// Словарь интерфейса Noxel: қазақша (kk), русский (ru), English (en).
// R(рус, қаз, eng) — строка на русском; E(eng, рус, қаз) — строка на английском (3D-мир).
// RT/ET — шаблоны: {n} {m} {k} — числа, {s} {s2} — вставки, которые тоже переводятся, {v} {v2} — вставки как есть.
// {n|форма|форма|форма} — множественное число (рус: 1/2–4/5+, eng: 1/иначе).
// H(ключ, рус, қаз, eng) — блоки с разметкой для элементов data-i18n="ключ".
(function () {
  'use strict';
  var exact = {}, templates = [], html = {};
  function R(ru, kk, en) { exact[ru] = { kk: kk, en: en }; }
  function E(en, ru, kk) { exact[en] = { ru: ru, kk: kk }; }
  function RT(ru, kk, en) { templates.push({ src: ru, kk: kk, en: en }); }
  function ET(en, ru, kk) { templates.push({ src: en, ru: ru, kk: kk }); }
  function H(key, ru, kk, en) { html[key] = { ru: ru, kk: kk, en: en }; }

  // ---------- общее ----------
  R('Начать', 'Бастау', 'Start');
  R('Продолжить', 'Жалғастыру', 'Continue');
  R('Подтвердить', 'Растау', 'Confirm');
  R('Далее', 'Әрі қарай', 'Next');
  R('Дальше', 'Әрі қарай', 'Next');
  R('Закрыть', 'Жабу', 'Close');
  R('Отмена', 'Болдырмау', 'Cancel');
  R('Отправить', 'Жіберу', 'Send');
  R('Верно!', 'Дұрыс!', 'Correct!');
  R('Верно.', 'Дұрыс.', 'Correct.');
  R('Верно', 'Дұрыс', 'Correct');
  R('Неверно.', 'Қате.', 'Wrong.');
  R('Урок', 'Сабақ', 'Lesson');
  R('Уроки', 'Сабақтар', 'Lessons');
  R('Задачи', 'Есептер', 'Problems');
  R('Задача', 'Есеп', 'Problem');
  R('Вопрос', 'Сұрақ', 'Question');
  R('Вопросы', 'Сұрақтар', 'FAQ');
  R('Ответ', 'Жауап', 'Answer');
  R('Причина', 'Себеп', 'Cause');
  R('Повтор', 'Қайталау', 'Retry');
  R('Повторить', 'Қайталау', 'Repeat');
  R('Математика', 'Математика', 'Math');
  R('Логика', 'Логика', 'Logic');
  R('Практика', 'Практика', 'Practice');
  R('Квесты', 'Квесттер', 'Quests');
  R('Профиль', 'Профиль', 'Profile');
  R('Результаты', 'Нәтижелер', 'Results');
  R('Тренажёр', 'Тренажёр', 'Trainer');
  R('Отчёт', 'Мұғалімге есеп', 'Report');
  R('Отчёт для учителя', 'Мұғалімге арналған есеп', 'Teacher report');
  R('отчёт для учителя', 'мұғалімге арналған есеп', 'teacher report');
  R('Нокс', 'Нокс', 'Nox');
  R('Уровень', 'Деңгей', 'Level');
  R('Тема', 'Тақырып', 'Topic');
  R('Закрыт', 'Жабық', 'Locked');
  R('Доступен', 'Қолжетімді', 'Available');
  R('Пройден', 'Өтілді', 'Completed');
  R('Пауза', 'Үзіліс', 'Pause');
  R('Играть', 'Ойнату', 'Play');
  R('Ещё раз', 'Тағы бір рет', 'Replay');
  R('Скачать APK', 'APK жүктеп алу', 'Download APK');
  R('Скачать APK для Android', 'Android үшін APK жүктеп алу', 'Download the Android APK');
  R('Звук вкл', 'Дыбыс қосулы', 'Sound on');
  R('Звук выкл', 'Дыбыс өшірулі', 'Sound off');
  R('На главную', 'Басты бетке', 'Home');
  R('К практике', 'Практикаға', 'To practice');
  R('Попробуй ещё раз.', 'Тағы байқап көр.', 'Try again.');
  R('Попробовать ещё раз', 'Тағы байқап көру', 'Try again');
  RT('Урок {n} из {m}', 'Сабақ {n}/{m}', 'Lesson {n} of {m}');
  RT('Урок {n} из {m} · {s}', 'Сабақ {n}/{m} · {s}', 'Lesson {n} of {m} · {s}');
  RT('Вопрос {n} из {m}', 'Сұрақ {n}/{m}', 'Question {n} of {m}');
  RT('Задача {n} из {m}', 'Есеп {n}/{m}', 'Problem {n} of {m}');
  RT('{n} из {m}', '{m} ішінен {n}', '{n} of {m}');
  RT('{n} задач', '{n} есеп', '{n} problems');
  RT('{s} · Noxel', '{s} · Noxel', '{s} · Noxel');

  // ---------- темы ----------
  R('Деление и остаток', 'Бөлу және қалдық', 'Division and remainder');
  R('Условия и логика', 'Шарттар және логика', 'Conditions and logic');
  R('Переменные', 'Айнымалылар', 'Variables');
  R('Циклы for и while', 'for және while циклдері', 'for and while loops');
  R('Списки', 'Тізімдер', 'Lists');
  R('Строки и срезы', 'Жолдар және кесінділер', 'Strings and slices');
  R('Функции', 'Функциялар', 'Functions');
  R('Цикл в цикле', 'Цикл ішіндегі цикл', 'Nested loops');
  R('Поиск максимума', 'Максимумды іздеу', 'Finding the maximum');
  R('Поиск и максимум', 'Іздеу және максимум', 'Search and maximum');
  R('Словари', 'Сөздіктер', 'Dictionaries');
  R('Сортировка пузырьком', 'Көпіршікті сұрыптау', 'Bubble sort');
  R('Сортировка', 'Сұрыптау', 'Sorting');
  R('Скорость алгоритма', 'Алгоритм жылдамдығы', 'Algorithm speed');
  R('Рекурсия', 'Рекурсия', 'Recursion');
  R('Стек и очередь', 'Стек және кезек', 'Stack and queue');
  R('Два указателя', 'Екі көрсеткіш', 'Two pointers');
  R('Префиксные суммы', 'Префикс қосындылары', 'Prefix sums');
  R('Бинарный поиск', 'Екілік іздеу', 'Binary search');
  R('Циклы', 'Циклдер', 'Loops');
  R('Присваивание', 'Меншіктеу', 'Assignment');
  R('Сравнения', 'Салыстыру', 'Comparisons');
  R('Лёгкий уровень', 'Жеңіл деңгей', 'Easy level');
  R('Средний уровень', 'Орташа деңгей', 'Medium level');
  R('Сложный уровень', 'Күрделі деңгей', 'Hard level');
  R('Лёгкий', 'Жеңіл', 'Easy');
  R('Средний', 'Орташа', 'Medium');
  R('Сложный', 'Күрделі', 'Hard');
  R('Лёгкие', 'Жеңіл', 'Easy');
  R('Средние', 'Орташа', 'Medium');
  R('Трудные', 'Қиын', 'Hard');
  R('лёгкие', 'жеңіл', 'easy');
  R('средние', 'орташа', 'medium');
  R('трудные', 'қиын', 'hard');
  ['лёгкие', 'средние', 'трудные'].forEach(function (w, i) {
    var kk = ['жеңіл', 'орташа', 'қиын'][i], en = ['easy', 'medium', 'hard'][i];
    ['+', '++', '+++'].forEach(function (p) { R(p + w, p + kk, p + en); });
  });

  // ---------- лендинг ----------
  R('Путь ученика', 'Оқушы жолы', 'Learner journey');
  R('Как это работает', 'Қалай жұмыс істейді', 'How it works');
  R('Математика · алгоритмы', 'Математика · алгоритмдер', 'Math · algorithms');
  H('hero.h1',
    'Тренажёр по математике и алгоритмам, который объясняет <span class="ul">каждую ошибку</span>',
    'Математика мен алгоритмдер тренажёры <span class="ul">әр қатені</span> түсіндіреді',
    'A math and algorithms trainer that explains <span class="ul">every mistake</span>');
  R('Три карточки за три минуты. Нокс находит причину ошибки, даёт повторить только неверные карточки и подбирает новую задачу под слабое место.',
    'Үш минутта үш карточка. Нокс қатенің себебін табады, тек қате карточкаларды қайталатады және әлсіз тұсыңа жаңа есеп іріктейді.',
    'Three cards in three minutes. Nox finds the cause of each mistake, lets you retry only the cards you got wrong and picks a new problem for your weak spot.');
  R('Начать тренировку', 'Жаттығуды бастау', 'Start training');
  R('Уроки за 30 секунд', '30 секундтық сабақтар', '30-second lessons');
  R('Без регистрации · в браузере и на телефоне', 'Тіркелусіз · браузерде және телефонда', 'No sign-up · in the browser and on your phone');
  R('Похоже, причина: ошибка на единицу', 'Себебі, сірә: бірге қателесу', 'Looks like the cause: an off-by-one error');
  R('Посчитай повторы по одному: 1-й, 2-й, 3-й, 4-й. Сигналов 4.', 'Қайталауларды бір-бірлеп сана: 1-ші, 2-ші, 3-ші, 4-ші. Сигнал саны — 4.', 'Count the repeats one by one: 1st, 2nd, 3rd, 4th. That makes 4 signals.');
  R('Ошибка на единицу', 'Бірге қателесу', 'Off-by-one error');
  R('Повтор ошибок', 'Қателерді қайталау', 'Retrying mistakes');
  R('(01) Путь ученика · навык «Циклы»', '(01) Оқушы жолы · «Циклдер» дағдысы', '(01) Learner journey · skill “Loops”');
  R('Начало. Модель ещё не знает, что ты умеешь.', 'Бастау. Модель сенің не білетініңді әлі білмейді.', 'Start. The model doesn’t know yet what you can do.');
  R('P(знает) = 30% — стартовая оценка BKT', 'P(біледі) = 30% — BKT бастапқы бағасы', 'P(knows) = 30% — the starting BKT estimate');
  R('Ответ «3» на вопрос про сигналы.', 'Сигналдар туралы сұраққа «3» деген жауап.', 'Answer “3” to the signals question.');
  R('Нокс нашёл причину: ошибка на единицу', 'Нокс себебін тапты: бірге қателесу', 'Nox found the cause: an off-by-one error');
  R('Повтор карточки и новая задача «для i от 2 до 6».', 'Карточканы қайталау және «i 2-ден 6-ға дейін» деген жаңа есеп.', 'A retry of the card and a new problem “for i from 2 to 6”.');
  R('Повтор почти не повышает оценку, новая задача — да', 'Қайталау бағаны дерлік көтермейді, ал жаңа есеп көтереді', 'A retry barely raises the estimate, a new problem does');
  R('Вторая новая задача решена верно.', 'Екінші жаңа есеп дұрыс шешілді.', 'The second new problem is solved correctly.');
  R('Заблуждение исправлено, навык освоен', 'Қате түсінік түзетілді, дағды меңгерілді', 'Misconception fixed, skill mastered');
  RT('Повтор № {n}', '{n}-қайталау', 'Retry #{n}');
  R('Сколько раз прозвучит сигнал по команде «повторить 4 раза»?', '«4 рет қайтала» командасы бойынша сигнал неше рет естіледі?', 'How many times will the signal sound for the command “repeat 4 times”?');
  R('Верно! На каждом из четырёх повторов звучит один сигнал.', 'Дұрыс! Төрт қайталаудың әрқайсысында бір сигнал естіледі.', 'Correct! Each of the four repeats plays one signal.');
  R('Старт', 'Старт', 'Start');
  R('Освоено', 'Меңгерілді', 'Mastered');
  R('Пример траектории одного ученика', 'Бір оқушының жолынан мысал', 'Example of one learner’s path');
  R('18 тем на Python: от деления с остатком до бинарного поиска. В каждом уроке Нокс показывает код и спрашивает, что он выведет, разбирает частую ошибку, запускает программу по строкам и даёт правило.',
    'Python тіліндегі 18 тақырып: қалдықпен бөлуден екілік іздеуге дейін. Әр сабақта Нокс кодты көрсетіп, ол не шығаратынын сұрайды, жиі кездесетін қатені талдайды, бағдарламаны жол-жолымен іске қосады және ережені айтады.',
    '18 topics in Python, from division with remainder to binary search. In each lesson Nox shows the code and asks what it will print, breaks down a common mistake, runs the program line by line and gives the rule.');
  R('Смотреть уроки', 'Сабақтарды көру', 'Watch lessons');
  RT('Урок {n} · {s} — смотреть', 'Сабақ {n} · {s} — көру', 'Lesson {n} · {s} — watch');
  R('Ошибка полезна, когда понятна её причина', 'Себебі түсінікті болса, қате пайдалы', 'A mistake is useful when you understand its cause');
  R('Обычная викторина говорит только «неверно». Noxel объясняет, какое заблуждение стоит за ответом, и тренирует именно его.',
    'Кәдімгі викторина тек «қате» дейді. Noxel жауаптың артында қандай қате түсінік тұрғанын түсіндіреді және дәл соны жаттықтырады.',
    'A regular quiz only says “wrong”. Noxel explains which misconception is behind the answer and trains exactly that.');
  R('Ответь на карточку', 'Карточкаға жауап бер', 'Answer a card');
  R('По одному вопросу. Выбери вариант и подтверди: без выбора дальше не пройти.', 'Бір-бір сұрақтан. Нұсқаны таңдап, раста: таңдамасаң, әрі қарай өте алмайсың.', 'One question at a time. Pick an option and confirm: you can’t move on without choosing.');
  R('Узнай причину', 'Себебін біл', 'Find out the cause');
  R('Каждый неверный вариант связан с типичным заблуждением. Нокс объясняет его простыми словами.', 'Әр қате нұсқа белгілі бір қате түсінікпен байланысты. Нокс оны қарапайым сөзбен түсіндіреді.', 'Each wrong option is linked to a typical misconception. Nox explains it in simple words.');
  H('how.mock',
    'Похоже, это <span class="hl">ошибка на единицу</span>. Повторов ровно 4, на каждом по сигналу.',
    'Бұл <span class="hl">бірге қателесу</span> сияқты. Дәл 4 қайталау, әрқайсысында бір сигнал.',
    'Looks like an <span class="hl">off-by-one error</span>. There are exactly 4 repeats, one signal each.');
  R('Закрепи', 'Бекіт', 'Lock it in');
  R('Повтори только ошибки, потом реши новые задачи, которые модель подобрала под слабое место.', 'Тек қателерді қайтала, содан кейін модель әлсіз тұсыңа іріктеген жаңа есептерді шеш.', 'Retry only your mistakes, then solve new problems the model picked for your weak spot.');
  R('Новая задача: «для i от 2 до 6 включительно: подать сигнал»', 'Жаңа есеп: «i 2-ден 6-ға дейін қоса алғанда: сигнал беру»', 'New problem: “for i from 2 to 6 inclusive: play a signal”');
  R('Как на уроке, только с разбором', 'Сабақтағыдай, тек талдауымен', 'Like in class, but with a breakdown');
  R('Основной сценарий сделан точно по заданию: результат и история раундов всегда на виду.', 'Негізгі сценарий тапсырмаға дәл сай жасалған: нәтиже мен раундтар тарихы үнемі көз алдыңда.', 'The main scenario follows the brief exactly: the result and the round history are always in view.');
  R('Результат «X из 3» после основной попытки', 'Негізгі әрекеттен кейін «3 ішінен X» нәтижесі', 'An “X of 3” result after the main attempt');
  R('Повтор только тех карточек, где была ошибка, пока все не будут решены', 'Тек қате кеткен карточкалар қайталанады, бәрі шешілгенше', 'Only the cards with mistakes are retried, until all of them are solved');
  R('История каждого раунда: сколько верно и сколько карточек', 'Әр раундтың тарихы: қаншасы дұрыс және неше карточка', 'History of every round: how many are correct and how many cards');
  R('Клавиши 1, 2, 3 и Enter для быстрой тренировки', 'Жылдам жаттығу үшін 1, 2, 3 және Enter пернелері', 'Keys 1, 2, 3 and Enter for quick practice');
  R('Основная попытка', 'Негізгі әрекет', 'Main attempt');
  R('Зачёт дают при балле ≥ 70. Что получит ученик с 70 баллами?', 'Сынақ ≥ 70 балл болғанда қойылады. 70 балл алған оқушы не алады?', 'A pass is given for a score ≥ 70. What does a student with 70 points get?');
  R('Зачёт', 'Сынақтан өтті', 'Pass');
  R('Незачёт', 'Сынақтан өтпеді', 'Fail');
  H('screen.who',
    'Знак ≥ читается «больше <span class="hl">или равно</span>». 70 ≥ 70 верно, значит, зачёт.',
    '≥ таңбасы «үлкен <span class="hl">немесе тең</span>» деп оқылады. 70 ≥ 70 дұрыс, демек, сынақтан өтті.',
    'The ≥ sign reads “greater than <span class="hl">or equal to</span>”. 70 ≥ 70 is true, so it’s a pass.');
  R('Нокс знает типичные ошибки', 'Нокс жиі кездесетін қателерді біледі', 'Nox knows typical mistakes');
  R('Для каждого неверного варианта записана своя причина. Тренажёр показывает её сразу после ответа, а в итоге собирает список найденных причин.', 'Әр қате нұсқаның өз себебі жазылған. Тренажёр оны жауаптан кейін бірден көрсетеді, ал соңында табылған себептер тізімін жинайды.', 'Every wrong option has its own recorded cause. The trainer shows it right after the answer and collects a list of the causes it found at the end.');
  R('Кажется, что присваивание не меняет переменную', 'Меншіктеу айнымалыны өзгертпейтін сияқты көрінеді', 'It seems that assignment doesn’t change the variable');
  R('Перепутана операция', 'Амал шатастырылған', 'The operation is mixed up');
  R('Тело цикла будто выполняется один раз', 'Цикл денесі бір-ақ рет орындалатындай көрінеді', 'The loop body seems to run only once');
  R('Знак ≥ перепутан со знаком >', '≥ таңбасы > таңбасымен шатастырылған', 'The ≥ sign is confused with >');
  R('Модель знаний считает честно', 'Білім моделі әділ есептейді', 'The knowledge model counts honestly');
  R('Bayesian Knowledge Tracing после каждого ответа пересчитывает вероятность, что навык освоен. Верный ответ на повторе почти не повышает оценку: правильный вариант ты уже видел.',
    'Bayesian Knowledge Tracing әр жауаптан кейін дағдының меңгерілу ықтималдығын қайта есептейді. Қайталаудағы дұрыс жауап бағаны дерлік көтермейді: дұрыс нұсқаны сен бұрын көргенсің.',
    'Bayesian Knowledge Tracing recalculates the probability that a skill is mastered after every answer. A correct answer on a retry barely raises the estimate: you have already seen the right option.');
  R('Три навыка: присваивание, циклы, сравнения', 'Үш дағды: меншіктеу, циклдер, салыстыру', 'Three skills: assignment, loops, comparisons');
  R('Задачи «Закрепить» подбираются под неисправленное заблуждение', '«Бекіту» есептері түзетілмеген қате түсінікке қарай іріктеледі', '“Lock in” problems are picked for a misconception that isn’t fixed yet');
  R('Заблуждение считается исправленным после двух новых верных задач', 'Екі жаңа есеп дұрыс шешілгеннен кейін қате түсінік түзетілді деп саналады', 'A misconception counts as fixed after two new problems are solved correctly');
  R('Основы алгоритмов', 'Алгоритм негіздері', 'Algorithm basics');
  R('пример после тренировки', 'жаттығудан кейінгі мысал', 'example after a session');
  R('«Покажи по шагам»', '«Қадамдап көрсет»', '“Show me step by step”');
  R('После ответа можно пройти задачу шаг за шагом: как меняется переменная, сколько раз выполнился цикл и где граница у сравнения.', 'Жауаптан кейін есепті қадам-қадаммен өтуге болады: айнымалы қалай өзгереді, цикл неше рет орындалды және салыстырудың шегі қайда.', 'After answering you can walk through the problem step by step: how the variable changes, how many times the loop ran and where the comparison’s boundary is.');
  R('NexoLED — карманный тренажёр', 'NexoLED — қалта тренажёры', 'NexoLED — a pocket trainer');
  R('Небольшое устройство, которое учит основам программирования через короткие задачи-головоломки в формате игры. Нокс ведёт ученика: спрашивает, как меняется значение, сколько раз что-то повторится и как сравнение решает результат.',
    'Бағдарламалау негіздерін ойын түріндегі қысқа жұмбақ-есептер арқылы үйрететін шағын құрылғы. Нокс оқушыны бастап жүреді: мән қалай өзгеретінін, бір нәрсе неше рет қайталанатынын және салыстыру нәтижені қалай шешетінін сұрайды.',
    'A small handheld device that helps students learn the basics of programming through short, game-like puzzles. Nox guides you as you answer questions about how programs work: how a value changes, how many times something repeats, and how comparisons decide the result.');
  R('Главное отличие NexoLED — как он работает с ошибками. Он не просто говорит «неверно», а находит причину ошибки, объясняет её простыми словами и может показать решение по шагам. Потом даёт новые задачи по самым трудным темам, а второй экран показывает, как растут навыки.',
    'NexoLED-тің басты ерекшелігі — қателермен жұмысы. Ол жай ғана «қате» демейді: қатенің себебін тауып, оны қарапайым сөзбен түсіндіреді және шешімін қадам-қадаммен көрсете алады. Содан кейін ең қиын тақырыптар бойынша жаңа есептер береді, ал екінші экран дағдыларың қалай өсіп жатқанын көрсетеді.',
    'What makes NexoLED different is how it handles mistakes. Instead of just saying “wrong”, it works out why you got it wrong, explains the reason in simple words, and can show the solution step by step. It then gives you new puzzles focused on the topics you find hardest, and a second screen shows your progress as your skills grow.');
  R('NexoLED работает без интернета и поддерживает казахский, русский и английский языки — начать учиться может любой ученик, где угодно.',
    'NexoLED интернетсіз жұмыс істейді және қазақ, орыс, ағылшын тілдерін қолдайды — кез келген оқушы кез келген жерде оқуды бастай алады.',
    'NexoLED works without internet and supports Kazakh, Russian and English. That makes it easy for any student to pick up and start learning, anywhere.');
  R('Смотреть видео', 'Бейнені көру', 'Watch the video');
  R('Корпус для 3D-печати', '3D-басып шығаруға арналған корпус', 'Case for 3D printing');
  R('Нужна регистрация?', 'Тіркелу керек пе?', 'Do I need to sign up?');
  R('Нет. Тренажёр открывается в браузере и сразу готов к работе, на компьютере и на телефоне.', 'Жоқ. Тренажёр браузерде ашылады және компьютерде де, телефонда да бірден жұмысқа дайын.', 'No. The trainer opens in the browser and is ready to go right away, on a computer or a phone.');
  R('Это нейросеть?', 'Бұл нейрожелі ме?', 'Is this a neural network?');
  R('Нет. Разбор ошибок и подбор задач работают по прозрачным правилам и формуле BKT прямо в браузере. Каждое правило проверено автотестами, а ответы в новых задачах вычисляет программа.',
    'Жоқ. Қателерді талдау мен есептерді іріктеу ашық ережелер мен BKT формуласы бойынша тікелей браузерде жұмыс істейді. Әр ереже автотестпен тексерілген, ал жаңа есептердің жауабын бағдарлама есептейді.',
    'No. Mistake analysis and problem selection run on transparent rules and the BKT formula right in the browser. Every rule is covered by automated tests, and the answers to new problems are computed by the program.');
  R('Откуда берутся новые задачи?', 'Жаңа есептер қайдан алынады?', 'Where do new problems come from?');
  R('Их создаёт генератор по шаблонам навыка. Модель выбирает навык и заблуждение, которое ещё не исправлено, и не повторяет задачи, которые ты уже видел.',
    'Оларды дағды үлгілері бойынша генератор жасайды. Модель әлі түзетілмеген дағды мен қате түсінікті таңдайды және сен көрген есептерді қайталамайды.',
    'A generator builds them from skill templates. The model picks a skill and a misconception that isn’t fixed yet and doesn’t repeat problems you have already seen.');
  R('Сохраняется ли прогресс?', 'Прогресс сақтала ма?', 'Is my progress saved?');
  R('Прогресс хранится до перезагрузки страницы. Кнопка «Начать заново» очищает историю.', 'Прогресс бет қайта жүктелгенше сақталады. «Қайта бастау» батырмасы тарихты тазалайды.', 'Progress is kept until the page is reloaded. The “Start over” button clears the history.');
  R('Кто сделал Noxel?', 'Noxel-ді кім жасады?', 'Who made Noxel?');
  R('Команда школьной лиги хакатона Co-Pilot School Final 2026, направление EdTech.', 'Co-Pilot School Final 2026 хакатонының мектеп лигасындағы команда, EdTech бағыты.', 'A team from the school league of the Co-Pilot School Final 2026 hackathon, EdTech track.');
  R('Три минуты, и ты знаешь, где ошибаешься', 'Үш минут — және сен қай жерде қателесетініңді білесің', 'Three minutes, and you know where you go wrong');
  R('Пройди три карточки перед уроком. Нокс уже ждёт.', 'Сабақ алдында үш карточкадан өт. Нокс күтіп тұр.', 'Do three cards before class. Nox is waiting.');
  R('Тренажёр по математике и алгоритмам с разбором причин ошибок.', 'Қателердің себебін талдайтын математика мен алгоритмдер тренажёры.', 'A math and algorithms trainer that breaks down the causes of mistakes.');
  R('Учебная карта', 'Оқу картасы', 'Learning map');
  R('Маршрут уроков', 'Сабақтар маршруты', 'Lesson route');
  R('Голосовая арена', 'Дауыс аренасы', 'Voice arena');
  R('Проект', 'Жоба', 'Project');
  R('Школьная лига · EdTech', 'Мектеп лигасы · EdTech', 'School league · EdTech');
  R('Демо', 'Демо', 'Demo');
  R('© 2026 Noxel. Нокс — маскот проекта.', '© 2026 Noxel. Нокс — жобаның талисманы.', '© 2026 Noxel. Nox is the project mascot.');
  R('Разделы', 'Бөлімдер', 'Sections');
  R('Путь ученика: от первой ошибки к освоению навыка', 'Оқушы жолы: алғашқы қатеден дағдыны меңгеруге дейін', 'Learner journey: from the first mistake to mastering a skill');
  R('NexoLED — видео', 'NexoLED — бейне', 'NexoLED — video');
  R('NexoLED: джойстик, цветной экран, два OLED-экрана и крестовина', 'NexoLED: джойстик, түрлі түсті экран, екі OLED экран және айқыш батырма', 'NexoLED: joystick, color screen, two OLED screens and a d-pad');
  R('Нокс празднует', 'Нокс қуанып жатыр', 'Nox celebrating');
  R('Разделы учебной карты', 'Оқу картасының бөлімдері', 'Learning map sections');

  H('bkt.formula', 'P(L|верно) = P(L)(1−S) / [P(L)(1−S) + (1−P(L))G]\nP(L) ← P(L|ответ) + (1 − P(L|ответ))·T',
    'P(L|дұрыс) = P(L)(1−S) / [P(L)(1−S) + (1−P(L))G]\nP(L) ← P(L|жауап) + (1 − P(L|жауап))·T',
    'P(L|correct) = P(L)(1−S) / [P(L)(1−S) + (1−P(L))G]\nP(L) ← P(L|answer) + (1 − P(L|answer))·T');

  // ---------- тренажёр (три карточки) ----------
  R('Noxel — тренажёр по алгоритмам', 'Noxel — алгоритмдер тренажёры', 'Noxel — algorithms trainer');
  R('Тренажёр по алгоритмам', 'Алгоритмдер тренажёры', 'Algorithms trainer');
  R('Привет! Я Нокс. Выбери ответ и нажми «Подтвердить».', 'Сәлем! Мен Нокспын. Жауапты таңдап, «Растау» батырмасын бас.', 'Hi! I’m Nox. Pick an answer and press “Confirm”.');
  R('Освоение навыков', 'Дағдыларды меңгеру', 'Skill mastery');
  R('Оценка модели BKT: вероятность, что навык освоен', 'BKT моделінің бағасы: дағдының меңгерілу ықтималдығы', 'BKT model estimate: probability that the skill is mastered');
  R('Цель тренировки', 'Жаттығу мақсаты', 'Session goal');
  R('карточки решены', 'карточка шешілді', 'cards solved');
  R('Серия', 'Серия', 'Streak');
  R('подряд верно', 'қатарынан дұрыс', 'correct in a row');
  RT('Лучшая: {n}', 'Ең үздігі: {n}', 'Best: {n}');
  R('Нокс — проводник Noxel · клавиши', 'Нокс — Noxel жолбасшысы · пернелер', 'Nox is the Noxel guide · keys');
  R('— выбор,', '— таңдау,', '— choose,');
  R('— подтвердить / далее', '— растау / әрі қарай', '— confirm / next');
  R('Всего верных ответов', 'Барлық дұрыс жауап', 'Total correct answers');
  R('Варианты ответа', 'Жауап нұсқалары', 'Answer options');
  RT('Неверно. Правильный ответ: {s}', 'Қате. Дұрыс жауап: {s}', 'Wrong. The correct answer is {s}');
  RT('{s} (×{n})', '{s} (×{n})', '{s} (×{n})');
  RT('Похоже, причина: {s}', 'Себебі, сірә: {s}', 'Looks like the cause: {s}');
  RT('Сигналов: {n}', 'Сигнал саны: {n}', 'Signals: {n}');
  R('Следующий шаг', 'Келесі қадам', 'Next step');
  RT('Готово: шаг {n} из {m}', 'Дайын: {n}/{m} қадам', 'Done: step {n} of {m}');
  R('Скрыть шаги', 'Қадамдарды жасыру', 'Hide steps');
  R('Покажи по шагам', 'Қадамдап көрсет', 'Show me step by step');
  R('Это карточка, где была ошибка. Попробуем ещё раз — у тебя получится!', 'Бұл — қате кеткен карточка. Тағы бір байқап көрейік — сенің қолыңнан келеді!', 'This is the card you got wrong. Let’s try again — you’ve got this!');
  R('Не спеши: представь, что делает каждая команда.', 'Асықпа: әр команда не істейтінін елестетіп көр.', 'Take your time: picture what each command does.');
  R('К результату', 'Нәтижеге', 'To the result');
  R('Основная попытка завершена', 'Негізгі әрекет аяқталды', 'Main attempt complete');
  RT('Повтор № {n} завершён', '{n}-қайталау аяқталды', 'Retry #{n} complete');
  RT('Ошибок осталось: {n}. Повторим только эти карточки.', 'Қалған қателер: {n}. Тек осы карточкаларды қайталаймыз.', 'Mistakes left: {n}. We’ll retry only these cards.');
  R('Все карточки с первой попытки!', 'Барлық карточка бірінші әрекеттен шешілді!', 'All cards on the first try!');
  R('Все ошибки исправлены.', 'Барлық қате түзетілді.', 'All mistakes fixed.');
  R('верных', 'дұрыс', 'correct');
  R('Тренировка завершена!', 'Жаттығу аяқталды!', 'Session complete!');
  R('История раундов', 'Раундтар тарихы', 'Round history');
  R('Раунд', 'Раунд', 'Round');
  R('Карточек', 'Карточка', 'Cards');
  R('Найденные причины ошибок', 'Табылған қате себептері', 'Causes of mistakes found');
  RT('Повторить ошибки ({n})', 'Қателерді қайталау ({n})', 'Retry mistakes ({n})');
  RT('Закрепить: {s}', 'Бекіту: {s}', 'Lock in: {s}');
  R('Начать заново', 'Қайта бастау', 'Start over');
  RT('Закрепление · {s}', 'Бекіту · {s}', 'Lock-in · {s}');
  R('Закрепление', 'Бекіту', 'Lock-in');
  R('в новых задачах', 'жаңа есептерде', 'in new problems');
  R('Задачи подобрала ML-модель под твои ошибки, ответы вычислены программой. История основной тренировки не изменилась.', 'Есептерді ML-модель сенің қателеріңе қарай іріктеді, жауаптарды бағдарлама есептеді. Негізгі жаттығу тарихы өзгерген жоқ.', 'An ML model picked these problems for your mistakes, and the program computed the answers. The history of the main session hasn’t changed.');
  R('Ещё задачи', 'Тағы есептер', 'More problems');
  R('К результатам', 'Нәтижелерге', 'To results');
  R('Я подобрал эту задачу специально для тебя!', 'Бұл есепті арнайы саған таңдадым!', 'I picked this problem just for you!');
  R('Итог', 'Қорытынды', 'Summary');
  R('Кажется, что присваивание не меняет переменную', 'Меншіктеу айнымалыны өзгертпейтін сияқты көрінеді', 'It seems that assignment doesn’t change the variable');
  R('Команда x = x + 2 читается справа налево: сначала считаем x + 2 = 5, потом кладём 5 обратно в x. Старое значение 3 заменяется.', 'x = x + 2 командасы оңнан солға қарай оқылады: алдымен x + 2 = 5 есептейміз, содан кейін 5-ті қайтадан x-ке саламыз. Ескі 3 мәні ауыстырылады.', 'The command x = x + 2 is read right to left: first we compute x + 2 = 5, then we put 5 back into x. The old value 3 is replaced.');
  R('Перепутана операция или ответ угадан', 'Амал шатастырылған немесе жауап болжап айтылған', 'The operation is mixed up or the answer was a guess');
  R('В команде стоит «+», а не «×»: 3 + 2 = 5. Проверьте операцию перед вычислением.', 'Командада «×» емес, «+» тұр: 3 + 2 = 5. Есептеу алдында амалды тексеріңіз.', 'The command has “+”, not “×”: 3 + 2 = 5. Check the operation before calculating.');
  R('Кажется, что тело цикла выполняется один раз', 'Цикл денесі бір-ақ рет орындалатындай көрінеді', 'It seems that the loop body runs only once');
  R('«Повторить 4 раза» значит, что команда внутри выполнится на каждом из четырёх повторов, а не один раз.', '«4 рет қайтала» дегеніміз — ішіндегі команда бір рет емес, төрт қайталаудың әрқайсысында орындалады.', '“Repeat 4 times” means the command inside runs on each of the four repeats, not just once.');
  R('Ошибка на единицу (off-by-one)', 'Бірге қателесу (off-by-one)', 'Off-by-one error');
  R('Посчитайте повторы по одному: 1-й, 2-й, 3-й, 4-й. На каждом — сигнал, значит, сигналов 4.', 'Қайталауларды бір-бірлеп санаңыз: 1-ші, 2-ші, 3-ші, 4-ші. Әрқайсысында сигнал бар, демек, сигнал саны — 4.', 'Count the repeats one by one: 1st, 2nd, 3rd, 4th. Each has a signal, so there are 4 signals.');
  R('≥ читается «больше или равно». 70 ≥ 70 — верно, поэтому 70 баллов дают зачёт. А вот 69 ≥ 70 — неверно.', '≥ «үлкен немесе тең» деп оқылады. 70 ≥ 70 — дұрыс, сондықтан 70 балл сынақтан өткізеді. Ал 69 ≥ 70 — дұрыс емес.', '≥ reads “greater than or equal to”. 70 ≥ 70 is true, so 70 points is a pass. But 69 ≥ 70 is false.');

  // ---------- задачи ----------
  R('Noxel — задачи по алгоритмам', 'Noxel — алгоритмдер бойынша есептер', 'Noxel — algorithm problems');
  R('Задачи по алгоритмам', 'Алгоритмдер бойынша есептер', 'Algorithm problems');
  R('Начнём с первой ступени', 'Бірінші сатыдан бастайық', 'Let’s start with the first step');
  R('Знания по темам', 'Тақырыптар бойынша білім', 'Knowledge by topic');
  R('Сложность', 'Күрделілік', 'Difficulty');
  R('Решено верно', 'Дұрыс шешілді', 'Solved correctly');
  R('Код программы', 'Бағдарлама коды', 'Program code');
  R('Все задачи уровня пройдены!', 'Деңгейдің барлық есебі өтілді!', 'All problems in this level are done!');
  RT('Верно: {n} из {m}. Выбери другой уровень или начни этот заново.', 'Дұрыс: {m} ішінен {n}. Басқа деңгейді таңда немесе осыны қайта баста.', 'Correct: {n} of {m}. Pick another level or restart this one.');
  R('Точно стереть ответы?', 'Жауаптарды шынымен өшіресің бе?', 'Erase your answers?');
  R('Начать уровень заново', 'Деңгейді қайта бастау', 'Restart the level');
  RT('Проверим ту же ошибку: {v}', 'Сол қатені тексерейік: {v}', 'Let’s check the same mistake: {v}');
  RT('Тема, которую стоит подтянуть: {s}', 'Күшейту керек тақырып: {s}', 'A topic to strengthen: {s}');

  // ---------- уроки ----------
  R('Уроки Noxel', 'Noxel сабақтары', 'Noxel lessons');
  RT('Просмотрено {n} из {m}', 'Көрілді: {n}/{m}', 'Watched {n} of {m}');
  R('Все 18 уроков просмотрены', 'Барлық 18 сабақ көрілді', 'All 18 lessons watched');
  RT('Начать: урок {n} · {s}', 'Бастау: {n}-сабақ · {s}', 'Start: lesson {n} · {s}');
  RT('Продолжить: урок {n} · {s}', 'Жалғастыру: {n}-сабақ · {s}', 'Continue: lesson {n} · {s}');
  R('Все уроки здесь уже просмотрены.', 'Мұндағы барлық сабақ көрілген.', 'You’ve watched all the lessons here.');
  R('Все', 'Барлығы', 'All');
  R('Не просмотренные', 'Көрілмегендер', 'Not watched');
  RT('урок {n} · 30 секунд', '{n}-сабақ · 30 секунд', 'lesson {n} · 30 seconds');
  RT('просмотрен · урок {n}', 'көрілді · {n}-сабақ', 'watched · lesson {n}');
  R('После каждого урока можно решить задание по теме. Клавиши в плеере: пробел — пауза, ← → — соседний урок. Просмотренные уроки попадают в',
    'Әр сабақтан кейін тақырып бойынша тапсырма шешуге болады. Плеердегі пернелер: бос орын — үзіліс, ← → — көрші сабақ. Көрілген сабақтар мына жерге түседі:',
    'After each lesson you can solve an exercise on the topic. Player keys: space — pause, ← → — previous or next lesson. Watched lessons show up in the');
  R('Тренироваться', 'Жаттығу', 'Practice');
  R('Решить задание', 'Тапсырманы шешу', 'Solve the exercise');
  R('Скачать MP4', 'MP4 жүктеп алу', 'Download MP4');
  R('Какие уроки показать', 'Қандай сабақтарды көрсету', 'Which lessons to show');
  RT('Урок {n}: {s}', 'Сабақ {n}: {s}', 'Lesson {n}: {s}');
  RT('Урок {n}: {s}, просмотрен', 'Сабақ {n}: {s}, көрілді', 'Lesson {n}: {s}, watched');
  R('Предыдущий урок', 'Алдыңғы сабақ', 'Previous lesson');
  R('Следующий урок', 'Келесі сабақ', 'Next lesson');
  R('Время урока', 'Сабақ уақыты', 'Lesson time');
  R('Уроки на Python за 30 секунд', '30 секундтық Python сабақтары', '30-second Python lessons');
  RT('Урок {n}', 'Сабақ {n}', 'Lesson {n}');
  R('Что выведет программа?', 'Бағдарлама не шығарады?', 'What will the program print?');
  RT('Попробуй ещё раз. {v}', 'Тағы байқап көр. {v}', 'Try again. {v}');

  // ---------- отчёт ----------
  RT('{v}. Прогресс на этом устройстве: курс, видеоуроки, задачи, знания по 18 темам и ошибки, которые стоит разобрать на уроке.',
    '{v}. Осы құрылғыдағы прогресс: курс, бейнесабақтар, есептер, 18 тақырып бойынша білім және сабақта талдауға тұрарлық қателер.',
    '{v}. Progress on this device: the course, video lessons, problems, knowledge of 18 topics and mistakes worth going over in class.');
  R('Отчёт для учителя · Noxel', 'Мұғалімге арналған есеп · Noxel', 'Teacher report · Noxel');
  R('В профиль', 'Профильге', 'To profile');
  R('Пример: ученик 8 класса. Прогресс на этом устройстве: курс, видеоуроки, задачи, знания по 18 темам и ошибки, которые стоит разобрать на уроке.',
    'Мысал: 8-сынып оқушысы. Осы құрылғыдағы прогресс: курс, бейнесабақтар, есептер, 18 тақырып бойынша білім және сабақта талдауға тұрарлық қателер.',
    'Example: an 8th-grade student. Progress on this device: the course, video lessons, problems, knowledge of 18 topics and mistakes worth going over in class.');
  R('Прогресс на этом устройстве: курс, видеоуроки, задачи, знания по 18 темам и ошибки, которые стоит разобрать на уроке.',
    'Осы құрылғыдағы прогресс: курс, бейнесабақтар, есептер, 18 тақырып бойынша білім және сабақта талдауға тұрарлық қателер.',
    'Progress on this device: the course, video lessons, problems, knowledge of 18 topics and mistakes worth going over in class.');
  R('Это пример отчёта на демо-данных, а не прогресс ученика.', 'Бұл — демо-деректердегі есеп үлгісі, оқушының прогресі емес.', 'This is a sample report on demo data, not a student’s progress.');
  R('Показать свои данные', 'Өз деректерімді көрсету', 'Show my data');
  R('уроков курса пройдено', 'курс сабағы өтілді', 'course lessons completed');
  R('видеоуроков просмотрено', 'бейнесабақ көрілді', 'video lessons watched');
  RT('задач решено верно из {n} (всего {m})', '{n} есептің дұрыс шешілгені (барлығы {m})', 'problems solved correctly out of {n} ({m} in total)');
  R('точность ответов', 'жауап дәлдігі', 'answer accuracy');
  R('Оценка модели, а не измерение: вероятность, что тема освоена (Bayesian Knowledge Tracing по мини-тесту, урокам и задачам).', 'Өлшем емес, модель бағасы: тақырыптың меңгерілу ықтималдығы (шағын тест, сабақтар және есептер бойынша Bayesian Knowledge Tracing).', 'A model estimate, not a measurement: the probability that a topic is mastered (Bayesian Knowledge Tracing from the placement test, lessons and problems).');
  R('Что разобрать на уроке', 'Сабақта не талдау керек', 'What to go over in class');
  R('Заблуждения, которые чаще всего стояли за неверными ответами.', 'Қате жауаптардың артында жиі тұрған қате түсініктер.', 'Misconceptions most often behind wrong answers.');
  RT('подтянуть тему «{s}» ({n}) на странице «Задачи», затем пройти урок {m} «{s2}».', '«Есептер» бетінде «{s}» тақырыбын ({n}) күшейту, содан кейін {m}-сабақты («{s2}») өту.', 'strengthen “{s}” ({n}) on the “Problems” page, then take lesson {m} “{s2}”.');
  RT('подтянуть тему «{s}» ({n}) на странице «Задачи».', '«Есептер» бетінде «{s}» тақырыбын ({n}) күшейту.', 'strengthen “{s}” ({n}) on the “Problems” page.');
  RT('пройти урок {m} «{s2}».', '{m}-сабақты («{s2}») өту.', 'take lesson {m} “{s2}”.');
  R('Ошибок нет — так держать!', 'Қате жоқ — осылай жалғастыр!', 'No mistakes — keep it up!');
  R('Пока нет ответов. Пусть ученик решит несколько задач на странице «Задачи».', 'Әзірге жауап жоқ. Оқушы «Есептер» бетінде бірнеше есеп шешсін.', 'No answers yet. Have the student solve a few problems on the “Problems” page.');
  R('Скопировать отчёт', 'Есепті көшіру', 'Copy report');
  R('Распечатать', 'Басып шығару', 'Print');
  R('Пример на демо-данных', 'Демо-деректердегі мысал', 'Demo data example');
  R('Данные хранятся только в этом браузере и никуда не отправляются.', 'Деректер тек осы браузерде сақталады және ешқайда жіберілмейді.', 'Data stays in this browser and is never sent anywhere.');
  R('Итоги', 'Қорытынды', 'Summary');
  R('Скопировано', 'Көшірілді', 'Copied');
  R('Не удалось скопировать — выделите текст вручную', 'Көшіру мүмкін болмады — мәтінді қолмен белгілеңіз', 'Couldn’t copy — select the text manually');

  // ---------- 3D-мир ----------
  E('Home', 'Главная', 'Басты бет');
  E('Learn', 'Учёба', 'Оқу');
  E('Practice', 'Практика', 'Практика');
  E('Quests', 'Квесты', 'Квесттер');
  E('Leaderboard', 'Личные рекорды', 'Жеке рекордтар');
  E('Profile', 'Профиль', 'Профиль');
  E('Voice Arena', 'Голосовая арена', 'Дауыс аренасы');
  E('THE ARCANE ISLES', 'ВОЛШЕБНЫЕ ОСТРОВА', 'СИҚЫРЛЫ АРАЛДАР');
  E('The Arcane Isles', 'Волшебные острова', 'Сиқырлы аралдар');
  E('Noxel · The Arcane Isles', 'Noxel · Волшебные острова', 'Noxel · Сиқырлы аралдар');
  RT('УРОКИ {v}', 'САБАҚТАР {v}', 'LESSONS {v}');
  R('УРОКИ', 'САБАҚТАР', 'LESSONS');
  E('Welcome back!', 'С возвращением!', 'Қайта қош келдің!');
  R('Изучай математику и алгоритмы вместе с Ноксом.', 'Математика мен алгоритмдерді Нокспен бірге үйрен.', 'Learn math and algorithms with Nox.');
  RT('Продолжить · урок {n}', 'Жалғастыру · {n}-сабақ', 'Continue · lesson {n}');
  R('ТЕКУЩИЙ УРОК', 'АҒЫМДАҒЫ САБАҚ', 'CURRENT LESSON');
  R('ПОВТОРЕНИЕ', 'ҚАЙТАЛАУ', 'REVIEW');
  R('ВПЕРЕДИ', 'АЛДА', 'AHEAD');
  R('К пройденным урокам', 'Өтілген сабақтарға', 'To completed lessons');
  E('Nox', 'Нокс', 'Нокс');
  E('Your familiar', 'Твой спутник', 'Сенің серігің');
  E('WORLD MAP', 'КАРТА МИРА', 'ӘЛЕМ КАРТАСЫ');
  E('World map', 'Карта мира', 'Әлем картасы');
  E('Adventure stats', 'Статистика приключений', 'Саяхат статистикасы');
  E('Daily Streak', 'Серия дней', 'Күндер сериясы');
  E('days', 'дней', 'күн');
  E('Daily Goal', 'Цель дня', 'Күндік мақсат');
  E('Lessons completed', 'Уроков пройдено', 'Өтілген сабақтар');
  E('Your Progress', 'Твой прогресс', 'Сенің прогресің');
  R('Математика и', 'Математика мен', 'Math and');
  R('алгоритмы', 'алгоритмдер', 'algorithms');
  ET('{n} / {m} lessons', '{n} / {m} уроков', '{n} / {m} сабақ');
  ET('Level {n}', 'Уровень {n}', 'Деңгей {n}');
  E('Quick Practice', 'Быстрая практика', 'Жылдам практика');
  E('Code', 'Код', 'Код');
  E('Logic', 'Логика', 'Логика');
  E('Math', 'Математика', 'Математика');
  E('Interactive island map', 'Интерактивная карта островов', 'Аралдардың интерактивті картасы');
  R('Noxel — главная', 'Noxel — басты бет', 'Noxel — home');
  E('View your profile', 'Открыть профиль', 'Профильді ашу');
  E('Your streak', 'Твоя серия', 'Сенің серияң');
  E('Your gems', 'Твои кристаллы', 'Сенің кристалдарың');
  E('Notifications', 'Уведомления', 'Хабарландырулар');
  E('Open navigation', 'Открыть меню', 'Мәзірді ашу');
  E('Main navigation', 'Главное меню', 'Басты мәзір');
  E('Collapse navigation', 'Свернуть меню', 'Мәзірді жию');
  E('Expand navigation', 'Развернуть меню', 'Мәзірді ашу');
  E('Your learning map', 'Твоя учебная карта', 'Сенің оқу картаң');
  RT('Урок {n} · {s} · Доступен', 'Сабақ {n} · {s} · Қолжетімді', 'Lesson {n} · {s} · Available');
  RT('Урок {n} · {s} · Закрыт', 'Сабақ {n} · {s} · Жабық', 'Lesson {n} · {s} · Locked');
  RT('Урок {n} · {s} · Пройден', 'Сабақ {n} · {s} · Өтілді', 'Lesson {n} · {s} · Completed');
  E('Scroll, drag or use the arrow keys to explore', 'Листай, тяни или используй стрелки, чтобы исследовать карту', 'Картаны зерттеу үшін айналдыр, сүйре немесе бағыт пернелерін қолдан');
  E('Explore the world map', 'Исследуй карту мира', 'Әлем картасын зертте');
  R('Предыдущие три урока', 'Алдыңғы үш сабақ', 'Previous three lessons');
  R('Следующие три урока', 'Келесі үш сабақ', 'Next three lessons');
  E('Collapse adventure stats', 'Свернуть статистику', 'Статистиканы жию');
  E('Expand adventure stats', 'Развернуть статистику', 'Статистиканы ашу');
  E('Your adventure stats', 'Твоя статистика', 'Сенің статистикаң');
  E('Close dialog', 'Закрыть окно', 'Терезені жабу');
  E('Breadcrumb', 'Навигационная цепочка', 'Навигация жолы');
  R('Математика и алгоритмы', 'Математика мен алгоритмдер', 'Math and algorithms');
  R('18 уроков на Python по порядку: от деления с остатком до бинарного поиска.', '18 Python сабағы ретімен: қалдықпен бөлуден екілік іздеуге дейін.', '18 Python lessons in order: from division with remainder to binary search.');
  RT('УРОК {n} · {s}', 'САБАҚ {n} · {s}', 'LESSON {n} · {s}');
  R('УРОК', 'САБАҚ', 'LESSON');
  R('Видеотека уроков', 'Сабақтар бейнетекасы', 'Lesson video library');
  R('Этот остров ещё закрыт', 'Бұл арал әлі жабық', 'This island is still locked');
  RT('Пройди предыдущие уроки по порядку. Сейчас доступен урок {n} — «{s}».', 'Алдыңғы сабақтарды ретімен өт. Қазір {n}-сабақ қолжетімді — «{s}».', 'Complete the previous lessons in order. Lesson {n}, “{s}”, is available now.');
  RT('Перейти к уроку {n}', '{n}-сабаққа өту', 'Go to lesson {n}');
  R('Курс пройден', 'Курс өтілді', 'Course completed');
  R('Твой следующий урок', 'Келесі сабағың', 'Your next lesson');
  R('Все 18 уроков пройдены', 'Барлық 18 сабақ өтілді', 'All 18 lessons completed');
  R('Повторить курс', 'Курсты қайталау', 'Repeat the course');
  R('К математике', 'Математикаға', 'To math');
  R('«Я Нокс. Начнём с порядка действий или попробуем примеры на дроби?»', '«Мен Нокспын. Амалдар ретінен бастаймыз ба, әлде бөлшектерге мысал шешеміз бе?»', '“I’m Nox. Shall we start with the order of operations or try some fractions?”');
  E('“I’m counting the stars again. A loop would make the job easier! Want to trace one with me?”', '«Я снова считаю звёзды. С циклом было бы проще! Разберём один вместе?»', '«Мен тағы жұлдыз санап жүрмін. Циклмен оңайырақ болар еді! Біреуін бірге талдаймыз ба?»');
  E('“Hear that echo? Tell me how you’d solve a problem. I’m ready to listen!”', '«Слышишь эхо? Расскажи, как бы ты решил задачу. Я готов слушать!»', '«Жаңғырықты естідің бе? Есепті қалай шешетініңді айтып бер. Мен тыңдауға дайынмын!»');
  E('Meet Nox', 'Познакомься с Ноксом', 'Нокспен таныс');
  R('Посмотреть разбор · 30 секунд', 'Талдауды көру · 30 секунд', 'Watch the breakdown · 30 seconds');
  R('Посмотреть видеоразбор · 30 секунд', 'Бейнеталдауды көру · 30 секунд', 'Watch the video breakdown · 30 seconds');
  R('Видеоразбор · 30 секунд', 'Бейнеталдау · 30 секунд', 'Video breakdown · 30 seconds');
  R('Математика для алгоритмов', 'Алгоритмдерге арналған математика', 'Math for algorithms');
  R('Программирование на Python', 'Python тілінде бағдарламалау', 'Programming in Python');
  R('Здесь только математика. Уроки по коду — в разделе «Учёба».', 'Мұнда тек математика. Код сабақтары — «Оқу» бөлімінде.', 'Math only here. Coding lessons are in the “Learn” section.');
  R('Здесь только код на Python. Уроки по математике — в разделе «Математика».', 'Мұнда тек Python коды. Математика сабақтары — «Математика» бөлімінде.', 'Python code only here. Math lessons are in the “Math” section.');
  RT('Видеоразбор урока {n}', '{n}-сабақтың бейнеталдауы', 'Video breakdown of lesson {n}');
  R('Разберём решение.', 'Шешімді талдайық.', 'Let’s go through the solution.');
  RT('Возможная причина: {v}', 'Мүмкін себеп: {v}', 'Possible cause: {v}');
  R('К итогам курса', 'Курс қорытындысына', 'To the course summary');
  RT('Дальше: {s}', 'Әрі қарай: {s}', 'Next: {s}');
  E('Continue Learning', 'Продолжить учёбу', 'Оқуды жалғастыру');
  E('Your Gems', 'Твои кристаллы', 'Сенің кристалдарың');
  E('View quests', 'Смотреть квесты', 'Квесттерді көру');
  E('Voice Arena is open', 'Голосовая арена открыта', 'Дауыс аренасы ашық');
  E('Explore Codeforces problems with Nox.', 'Разбирай задачи Codeforces вместе с Ноксом.', 'Codeforces есептерін Нокспен бірге талда.');
  E('Your current streak is', 'Твоя текущая серия —', 'Қазіргі серияң —');
  ET('{n} days', '{n} {n|день|дня|дней}', '{n} күн');
  E('. Finish a new lesson or a Voice Arena challenge each day to keep it going.', '. Чтобы её сохранить, каждый день проходи новый урок или задание голосовой арены.', '. Серияны сақтау үшін күн сайын жаңа сабақ немесе дауыс аренасының тапсырмасын орында.');
  E('You have', 'У тебя', 'Сенде');
  ET('{n} gems', '{n} {n|кристалл|кристалла|кристаллов}', '{n} кристалл');
  E('. Earn 5 gems for a new challenge and collect 15 more for completing a quest.', '. За новое задание — 5 кристаллов, за выполненный квест — ещё 15.', '. Жаңа тапсырма үшін — 5 кристалл, орындалған квест үшін — тағы 15.');
  E('gems', 'кристаллы', 'кристалдар');
  E('The Practice Grove', 'Роща практики', 'Практика тоғайы');
  E('Practice Grounds', 'Площадка практики', 'Практика алаңы');
  E('Practice Grounds · Noxel', 'Площадка практики · Noxel', 'Практика алаңы · Noxel');
  E('Choose a skill to practise with Nox.', 'Выбери навык и тренируйся с Ноксом.', 'Дағдыны таңда да, Нокспен жаттық.');
  E('Choose a challenge', 'Выбери задание', 'Тапсырманы таңда');
  R('Автоподбор и разбор ошибок: от порядка действий до уравнений', 'Автоіріктеу және қателерді талдау: амалдар ретінен теңдеулерге дейін', 'Auto-selection and mistake analysis: from order of operations to equations');
  R('Код на Python', 'Python коды', 'Python code');
  R('225 задач: три уровня, по четыре ступени', '225 есеп: үш деңгей, әрқайсысында төрт саты', '225 problems: three levels, four steps each');
  R('Проверь условие', 'Шартты тексер', 'Check the condition');
  E('Codeforces Voice Arena', 'Голосовая арена Codeforces', 'Codeforces дауыс аренасы');
  E('Discuss your solution aloud', 'Обсуди решение вслух', 'Шешіміңді дауыстап талда');
  E('Speak for up to 30 seconds, then send the recording. Nox transcribes it on the server and replies aloud.', 'Говори до 30 секунд, затем отправь запись. Нокс распознает речь на сервере и ответит вслух.', '30 секундқа дейін сөйле, содан кейін жазбаны жібер. Нокс сөзді серверде танып, дауыстап жауап береді.');
  E('Spoken reasoning practice, not a judge: your code is not run, the answer is compared with three sample tests.', 'Тренировка рассуждения вслух, а не проверяющая система: код не запускается, ответ сверяется с тремя примерами.', 'Тексеруші жүйе емес, дауыстап пайымдау жаттығуы: код іске қосылмайды, жауап үш мысалмен салыстырылады.');
  R('Тренажёр с Ноксом', 'Нокспен тренажёр', 'Trainer with Nox');
  R('3 карточки · диагностика и повтор ошибок', '3 карточка · диагностика және қателерді қайталау', '3 cards · diagnosis and retrying mistakes');
  R('Ступень', 'Саты', 'Step');
  RT('Ступень {n}', 'Саты {n}', 'Step {n}');
  RT('решено {n} из {m}', 'шешілді: {n}/{m}', 'solved {n} of {m}');
  R('Реши три задачи, чтобы получить 50 XP.', '50 XP алу үшін үш есеп шеш.', 'Solve three problems to earn 50 XP.');
  R('Умный подбор: задачи сами меняют сложность под ученика', 'Ақылды іріктеу: есептер күрделілігін оқушыға қарай өзі өзгертеді', 'Smart selection: problems adjust their difficulty to the learner');
  R('Проверить ответ', 'Жауапты тексеру', 'Check answer');
  R('Подбор задач', 'Есептерді іріктеу', 'Problem selection');
  R('Умный подбор', 'Ақылды іріктеу', 'Smart selection');
  R('умный подбор', 'ақылды іріктеу', 'smart selection');
  R('повтор ошибок', 'қателерді қайталау', 'mistake review');
  R('Нокс подобрал:', 'Нокс таңдады:', 'Nox picked:');
  R('Оценка модели:', 'Модель бағасы:', 'Model estimate:');
  RT('тема «{s}» — {n}% · {s2}', '«{s}» тақырыбы — {n}% · {s2}', 'topic “{s}” — {n}% · {s2}');
  RT('тема «{s}» — {n}% → {m}% · {s2}', '«{s}» тақырыбы — {n}% → {m}% · {s2}', 'topic “{s}” — {n}% → {m}% · {s2}');
  R('не проверено', 'тексерілмеген', 'not tested yet');
  R('слабо', 'әлсіз', 'weak');
  R('растёт', 'өсіп келеді', 'growing');
  R('показано', 'көрсетілді', 'demonstrated');
  RT('{n}% · {s}', '{n}% · {s}', '{n}% · {s}');
  R('Оценка модели, а не измерение: она уточняется с каждым ответом.', 'Бұл өлшем емес, модель бағасы: әр жауаппен нақтыланады.', 'A model estimate, not a measurement: it sharpens with every answer.');
  R('Верно, с подсказкой Нокса.', 'Дұрыс, Нокстың көмегімен.', 'Correct, with a hint from Nox.');
  R('Такой ответ засчитан с меньшим весом: следующую задачу реши без подсказки.', 'Мұндай жауап аз салмақпен есептеледі: келесі есепті көмексіз шеш.', 'This answer counts for less: solve the next problem without a hint.');
  RT('Начнём с темы, где была ошибка в мини-тесте: {s}', 'Шағын тестте қате кеткен тақырыптан бастайық: {s}', 'Let’s start with the topic you missed in the placement test: {s}');
  R('Включить умный подбор', 'Ақылды іріктеуді қосу', 'Turn on smart selection');
  R('Все задачи уровня решены верно', 'Деңгейдің барлық есебі дұрыс шешілді', 'Every problem in this level is solved correctly');
  R('Вернёмся к задаче, где была ошибка', 'Қате кеткен есепке оралайық', 'Let’s return to a problem you got wrong');
  RT('Повтор ошибок: осталось {n}', 'Қателерді қайталау: {n} қалды', 'Mistake review: {n} left');
  R('Банк задач не загрузился.', 'Есептер банкі жүктелмеді.', 'The problem bank didn’t load.');
  RT('Ответ: {v}', 'Жауап: {v}', 'Answer: {v}');
  R('Следующая задача', 'Келесі есеп', 'Next problem');
  R('Обсудить решение с Ноксом', 'Шешімді Нокспен талқылау', 'Discuss the solution with Nox');
  R('Разбор с OpenAI. Ноксу передаются условие и сообщения этого обсуждения.', 'OpenAI арқылы талдау. Ноксқа есептің шарты мен осы талқылаудағы хабарламалар жіберіледі.', 'Breakdown with OpenAI. Nox receives the problem statement and the messages in this discussion.');
  R('Твоя идея', 'Сенің идеяң', 'Your idea');
  R('Доступна локальная подсказка. Для диалога с OpenAI требуется подключение.', 'Жергілікті кеңес қолжетімді. OpenAI-мен сұхбат үшін интернет қажет.', 'A local hint is available. Chatting with OpenAI needs a connection.');
  R('Ты', 'Сен', 'You');
  R('Нокс · OpenAI', 'Нокс · OpenAI', 'Nox · OpenAI');
  R('Дневной лимит ИИ исчерпан', 'ЖИ-дің күндік лимиті таусылды', 'Daily AI limit reached');
  R('ИИ недоступен', 'ЖИ қолжетімсіз', 'AI unavailable');
  RT('Локальная подсказка: {v}', 'Жергілікті кеңес: {v}', 'Local hint: {v}');
  R('Локальная подсказка:', 'Жергілікті кеңес:', 'Local hint:');
  R('Математическая практика', 'Математикалық практика', 'Math practice');
  R('Автоподбор по ответам', 'Жауаптар бойынша автоіріктеу', 'Auto-pick from answers');
  R('Порядок действий', 'Амалдар реті', 'Order of operations');
  R('Остаток от деления', 'Бөлудің қалдығы', 'Remainder');
  R('Дроби', 'Бөлшектер', 'Fractions');
  R('Проценты', 'Пайыздар', 'Percentages');
  R('Линейные уравнения', 'Сызықтық теңдеулер', 'Linear equations');
  R('Твой ответ', 'Сенің жауабың', 'Your answer');
  RT('Решено по теме: {n}', 'Тақырып бойынша шешілді: {n}', 'Solved in this topic: {n}');
  R('Реши три примера, чтобы получить 50 XP.', '50 XP алу үшін үш мысал шеш.', 'Solve three examples to earn 50 XP.');
  R('Награда за тему получена.', 'Тақырып үшін марапат алынды.', 'Topic reward received.');
  R('Тема выбрана вручную', 'Тақырып қолмен таңдалды', 'Topic chosen manually');
  R('Закрепляем тему после ошибки', 'Қатеден кейін тақырыпты бекітеміз', 'Reinforcing the topic after a mistake');
  R('Автоподбор', 'Автоіріктеу', 'Auto-pick');
  RT('Оценка освоения: {n}', 'Меңгеру бағасы: {n}', 'Mastery estimate: {n}');
  R('Первая попытка', 'Бірінші әрекет', 'First attempt');
  R('Введи число.', 'Сан енгіз.', 'Enter a number.');
  R('Следующий пример', 'Келесі мысал', 'Next example');
  R('Три урока основ и шесть тем для самостоятельной практики.', 'Негіздер бойынша үш сабақ және өз бетінше жаттығуға арналған алты тақырып.', 'Three foundation lessons and six topics for independent practice.');
  R('Подобрать математическую задачу', 'Математикалық есеп іріктеу', 'Pick a math problem');
  R('Практика по темам', 'Тақырыптар бойынша практика', 'Practice by topic');
  E('Logic Practice', 'Логическая практика', 'Логика практикасы');
  E('Logic Practice · Noxel', 'Логическая практика · Noxel', 'Логика практикасы · Noxel');
  E('Both sides of an AND condition must be true for the whole condition to be true.', 'Чтобы всё условие с AND было истинным, обе его части должны быть истинны.', 'AND шарты толық ақиқат болуы үшін оның екі бөлігі де ақиқат болуы керек.');
  E('Will the gate open?', 'Откроются ли ворота?', 'Қақпа ашыла ма?');
  E('Yes', 'Да', 'Иә');
  E('No', 'Нет', 'Жоқ');
  E('Nox has a key, but 2 is below the required 3 gems. The second condition is false.', 'У Нокса есть ключ, но 2 меньше нужных 3 кристаллов. Второе условие ложно.', 'Нокста кілт бар, бірақ 2 қажетті 3 кристалдан аз. Екінші шарт жалған.');
  E('Code Practice', 'Практика кода', 'Код практикасы');
  E('An assignment uses the current value on its right-hand side before storing the new value.', 'Присваивание сначала берёт текущее значение справа и только потом сохраняет новое.', 'Меншіктеу алдымен оң жақтағы ағымдағы мәнді алады, содан кейін ғана жаңа мәнді сақтайды.');
  E('How much energy does Nox have?', 'Сколько энергии у Нокса?', 'Нокстың энергиясы қанша?');
  E('Selection sort finds the smallest remaining value and puts it at the front of the unsorted part.', 'Сортировка выбором находит наименьшее из оставшихся значений и ставит его в начало неотсортированной части.', 'Таңдау арқылы сұрыптау қалған мәндердің ең кішісін тауып, оны сұрыпталмаған бөліктің басына қояды.');
  E('Which stone moves to index 0 on the first pass?', 'Какой камень окажется на индексе 0 после первого прохода?', 'Бірінші өтуде қай тас 0 индексіне ауысады?');
  E('The smallest value is 1, so it swaps with 8 at the first position.', 'Наименьшее значение — 1, поэтому оно меняется местами с 8 на первой позиции.', 'Ең кіші мән — 1, сондықтан ол бірінші орындағы 8-бен орын ауыстырады.');
  E('Sorting', 'Сортировка', 'Сұрыптау');
  E('Personal records', 'Личные рекорды', 'Жеке рекордтар');
  E('Your completed challenges, ranked by XP earned on this device.', 'Твои пройденные задания, по количеству XP на этом устройстве.', 'Осы құрылғыда алған XP бойынша сенің орындаған тапсырмаларың.');
  E('Challenge scores', 'Очки за задания', 'Тапсырма ұпайлары');
  E('Complete your first challenge to add a score.', 'Пройди первое задание, чтобы здесь появились очки.', 'Ұпай пайда болуы үшін алғашқы тапсырманы орында.');
  E('Start a lesson', 'Начать урок', 'Сабақты бастау');
  E('Nox challenge', 'Задание Нокса', 'Нокстың тапсырмасы');
  E('Leaderboard · Noxel', 'Рейтинг · Noxel', 'Рейтинг · Noxel');
  E('Adventurer Profile', 'Профиль путешественника', 'Саяхатшы профилі');
  E('Adventurer Profile · Noxel', 'Профиль путешественника · Noxel', 'Саяхатшы профилі · Noxel');
  E('Adventurer stats', 'Статистика путешественника', 'Саяхатшы статистикасы');
  E('Experience', 'Опыт', 'Тәжірибе');
  E('Gems', 'Кристаллы', 'Кристалдар');
  E('Lessons', 'Уроки', 'Сабақтар');
  E('Adventurer name', 'Имя путешественника', 'Саяхатшы есімі');
  E('Save profile', 'Сохранить профиль', 'Профильді сақтау');
  E('Profile saved.', 'Профиль сохранён.', 'Профиль сақталды.');
  R('Для синхронизации нажми «Войти в облако».', 'Синхрондау үшін «Бұлтқа кіру» батырмасын бас.', 'To sync, press “Sign in to the cloud”.');
  R('Войти в облако', 'Бұлтқа кіру', 'Sign in to the cloud');
  E('Quest log', 'Журнал квестов', 'Квест журналы');
  E('Your Quests', 'Твои квесты', 'Сенің квесттерің');
  E('Your Quests · Noxel', 'Твои квесты · Noxel', 'Сенің квесттерің · Noxel');
  E('Complete challenges and collect your gem rewards.', 'Выполняй задания и собирай кристаллы.', 'Тапсырмаларды орындап, кристалдар жина.');
  E('Daily explorer', 'Ежедневный исследователь', 'Күнделікті зерттеуші');
  E('Complete three lessons today.', 'Пройди сегодня три урока.', 'Бүгін үш сабақ өт.');
  E('Open lesson', 'Открыть урок', 'Сабақты ашу');
  R('Математик', 'Математик', 'Mathematician');
  R('Реши три примера по одной математической теме.', 'Бір математикалық тақырып бойынша үш мысал шеш.', 'Solve three examples on one math topic.');
  R('Открыть тренажёр', 'Тренажёрды ашу', 'Open the trainer');
  E('Voice challenger', 'Голосовой испытатель', 'Дауыс сынақшысы');
  E('Finish all three test cases for one Codeforces problem.', 'Пройди все три теста одной задачи Codeforces.', 'Бір Codeforces есебінің үш тестін де өт.');
  E('Enter Voice Arena', 'Войти в голосовую арену', 'Дауыс аренасына кіру');
  E('Claim reward', 'Забрать награду', 'Марапатты алу');
  E('Talk through a Codeforces problem with Nox.', 'Разбери задачу Codeforces вслух с Ноксом.', 'Codeforces есебін Нокспен дауыстап талда.');
  E('Talk through Codeforces problems with Nox.', 'Разбирай задачи Codeforces вслух с Ноксом.', 'Codeforces есептерін Нокспен дауыстап талда.');
  E('The Echo Spire', 'Башня эха', 'Жаңғырық мұнарасы');
  E('Deep in thought', 'В раздумьях', 'Ойға шомған');
  E('Full of excitement', 'Полон азарта', 'Құлшынысқа толы');
  E('Practise logic, code and maths under the stars.', 'Тренируй логику, код и математику под звёздами.', 'Жұлдыздар астында логиканы, кодты және математиканы жаттықтыр.');
  E('Midnight Observatory', 'Полуночная обсерватория', 'Түнгі обсерватория');
  E('Palace of the Arcane Isles', 'Дворец Волшебных островов', 'Сиқырлы аралдар сарайы');
  E('Voice Arena · Noxel', 'Голосовая арена · Noxel', 'Дауыс аренасы · Noxel');
  E('Language', 'Язык', 'Тіл');
  R('Язык', 'Язык', 'Language');
  R('Условие', 'Шарты', 'Problem');
  R('Обсудить идею', 'Идеяны талқылау', 'Discuss the idea');
  R('Проверить пример', 'Мысалды тексеру', 'Check the example');
  R('Входные данные', 'Кіріс деректері', 'Input');
  R('Объясни Ноксу свою идею', 'Ноксқа идеяңды түсіндір', 'Tell Nox your approach');
  R('Какой будет вывод?', 'Шығыс қандай болады?', 'What will the output be?');
  R('Надиктуй или напиши…', 'Айтып бер немесе жаз…', 'Speak or type here…');
  R('Говорить', 'Сөйлеу', 'Speak');
  R('Озвучивать ответы', 'Жауаптарды дауыстап оқу', 'Read replies aloud');
  R('Вкл', 'Қосу', 'On');
  R('Выкл', 'Өшіру', 'Off');
  R('Локальная подсказка', 'Жергілікті кеңес', 'Local hint');
  R('Нокс обдумывает ответ…', 'Нокс жауапты ойланып жатыр…', 'Nox is thinking…');
  R('Дневной лимит ИИ · Локальная подсказка', 'ЖИ күндік лимиті · Жергілікті кеңес', 'Daily AI limit · Local hint');
  R('ИИ недоступен · Локальная подсказка', 'ЖИ қолжетімсіз · Жергілікті кеңес', 'AI unavailable · Local hint');
  R('Верно! Ответ совпал с ожидаемым выводом.', 'Дұрыс! Жауап күтілген шығыспен сәйкес келді.', 'Correct! You matched the expected output.');
  R('Ещё раз разбери входные данные.', 'Кіріс деректерін тағы бір рет талда.', 'Try tracing this input again.');
  R('Ты прошёл все три примера.', 'Сен үш мысалдың бәрінен өттің.', 'You completed all three test cases.');
  R('Следующий пример готов.', 'Келесі мысал дайын.', 'The next input is ready.');
  R('В этом браузере голосовой ввод недоступен. Напиши идею выше.', 'Бұл браузерде дауыспен енгізу қолжетімсіз. Идеяңды жоғарыда жаз.', 'Speech input is unavailable in this browser. Type your idea above.');
  R('Разреши доступ к микрофону или введи текст.', 'Микрофонға рұқсат бер немесе мәтін енгіз.', 'Allow microphone access or type your idea.');
  R('Не удалось распознать речь. Попробуй ещё раз или введи текст.', 'Сөзді тану мүмкін болмады. Тағы байқап көр немесе мәтін енгіз.', 'No audio captured. Try again or type your idea.');
  R('Слушаю…', 'Тыңдап тұрмын…', 'Listening…');
  R('Стоп', 'Тоқта', 'Stop');
  R('Микрофон недоступен. Введи текст.', 'Микрофон қолжетімсіз. Мәтін енгіз.', 'Microphone unavailable. Type your idea.');
  R('Расскажи, какое условие ты хочешь проверить.', 'Қандай шартты тексергің келетінін айтып бер.', 'What condition would you check first?');
  R('Ожидание синхронизации', 'Синхрондауды күту', 'Waiting to sync');
  R('История хранится на этом устройстве', 'Тарих осы құрылғыда сақталады', 'History is stored on this device');
  RT('Попыток в Supabase: {n}', 'Supabase-тегі әрекеттер: {n}', 'Attempts in Supabase: {n}');
  R('Облако недоступно. Попытки останутся на устройстве до следующей синхронизации.', 'Бұлт қолжетімсіз. Әрекеттер келесі синхрондауға дейін құрылғыда қалады.', 'The cloud is unavailable. Attempts will stay on the device until the next sync.');
  R('Вход не завершён. Прогресс сохранён на этом устройстве.', 'Кіру аяқталмады. Прогресс осы құрылғыда сақталды.', 'Sign-in didn’t finish. Progress is saved on this device.');
  R('Подтверди вход в Noxel', 'Noxel-ге кіруді раста', 'Confirm sign-in to Noxel');

  // ---------- 3D-корпус ----------
  R('Корпус Noxel — 3D', 'Noxel корпусы — 3D', 'Noxel case — 3D');
  R('Верх корпуса', 'Корпустың үсті', 'Case top');
  R('Низ корпуса', 'Корпустың асты', 'Case bottom');
  R('Колпачки', 'Қақпақтар', 'Caps');
  R('Разнести', 'Ажырату', 'Explode');
  R('Спереди', 'Алдынан', 'Front');
  R('Сзади', 'Артынан', 'Back');
  R('Разнесённый', 'Ажыратылған', 'Exploded');

  // ---------- карточки тренажёра по заданию (js/quiz.js, js/trace.js, js/generator.js) ----------
  R('x = 3, затем x = x + 2. Чему равно x?', 'x = 3, сосын x = x + 2. x неге тең?', 'x = 3, then x = x + 2. What is x?');
  R('К прежнему значению 3 прибавили 2.', 'Бұрынғы 3 мәніне 2 қосылды.', 'We added 2 to the old value 3.');
  R('Сколько раз прозвучит сигнал по команде «повторить 4 раза: подать сигнал»?', '«4 рет қайтала: сигнал бер» командасы бойынша сигнал неше рет естіледі?',
    'How many times will the signal sound for the command “repeat 4 times: beep”?');
  R('На каждом из четырёх повторов звучит один сигнал.', 'Төрт қайталаудың әрқайсысында бір сигнал естіледі.', 'Each of the four repeats plays one signal.');
  R('Знак ≥ включает равенство.', '≥ таңбасы теңдікті қамтиды.', 'The ≥ sign includes equality.');
  R('Зачёт', 'Сынақтан өтті', 'Pass');
  R('Незачёт', 'Сынақтан өтпеді', 'Fail');
  RT('Повтор № {n}', '{n}-қайталау', 'Retry #{n}');
  RT('В x записали {n}.', 'x-ке {n} жазылды.', '{n} was stored in x.');
  RT('Справа считаем {v}.', 'Оң жақта есептейміз: {v}.', 'On the right we compute {v}.');
  RT('Результат {n} записали обратно в x. Старое значение {m} стёрто.', 'Нәтиже {n} қайтадан x-ке жазылды. Ескі {m} мәні өшірілді.',
    'The result {n} was written back to x. The old value {m} is erased.');
  RT('повтор {n} из {m}', '{m} қайталаудың {n}-і', 'repeat {n} of {m}');
  R('повтор', 'қайталау', 'repeat');
  R('сигналов', 'сигнал', 'signals');
  RT('Повтор {n}: один сигнал. Всего {m}.', '{n}-қайталау: бір сигнал. Барлығы {m}.', 'Repeat {n}: one signal. Total {m}.');
  RT('Повтор {n}: {k} сигнала. Всего {m}.', '{n}-қайталау: {k} сигнал. Барлығы {m}.', 'Repeat {n}: {k} signals. Total {m}.');
  RT('{v} — верно → Зачёт.', '{v} — ақиқат → Сынақтан өтті.', '{v} is true → Pass.');
  RT('{v} — неверно → Незачёт.', '{v} — жалған → Сынақтан өтпеді.', '{v} is false → Fail.');
  RT('Сначала считаем x {v} {n} = {m}, потом записываем результат обратно в x.', 'Алдымен x {v} {n} = {m} есептейміз, сосын нәтижені қайтадан x-ке жазамыз.',
    'First compute x {v} {n} = {m}, then write the result back to x.');
  RT('В команде «{v}», а не «{v2}»: {n} {s} {m} = {k}.', 'Командада «{v}», «{v2}» емес: {n} {s} {m} = {k}.', 'The command has “{v}”, not “{v2}”: {n} {s} {m} = {k}.');
  RT('x = {n}, затем x = x {v} {m}. Чему равно x?', 'x = {n}, сосын x = x {v} {m}. x неге тең?', 'x = {n}, then x = x {v} {m}. What is x?');
  RT('К прежнему значению {n} прибавили {m}: x = {k}.', 'Бұрынғы {n} мәніне {m} қосылды: x = {k}.', 'We added {m} to the old value {n}: x = {k}.');
  RT('Прежнее значение {n} умножили на {m}: x = {k}.', 'Бұрынғы {n} мәні {m}-ге көбейтілді: x = {k}.', 'The old value {n} was multiplied by {m}: x = {k}.');
  RT('x меняется после каждой команды: {v}.', 'x әр командадан кейін өзгереді: {v}.', 'x changes after every command: {v}.');
  RT('x = {n}, затем x = x + {m}, затем x = x + {k}. Чему равно x?', 'x = {n}, сосын x = x + {m}, сосын x = x + {k}. x неге тең?',
    'x = {n}, then x = x + {m}, then x = x + {k}. What is x?');
  RT('{n} + {m} = {k}, затем {v}.', '{n} + {m} = {k}, сосын {v}.', '{n} + {m} = {k}, then {v}.');
  R('подать сигнал', 'сигнал беру', 'beep');
  RT('подать сигнал {n} раза', 'сигналды {n} рет беру', 'beep {n} times');
  RT('Сколько сигналов прозвучит по команде «повторить {n} {v}: {s2}»?', '«{n} рет қайтала: {s2}» командасы бойынша неше сигнал естіледі?',
    'How many signals will sound for the command “repeat {n} {n|time|times}: {s2}”?');
  RT('Тело цикла выполняется на каждом из {n} повторов.', 'Цикл денесі {n} қайталаудың әрқайсысында орындалады.', 'The loop body runs on each of the {n} repeats.');
  RT('Повторов ровно {n}, не {m}. Посчитайте их по одному.', 'Қайталау дәл {n}, {m} емес. Оларды бір-бірлеп санаңыз.', 'There are exactly {n} repeats, not {m}. Count them one by one.');
  RT('{n} {v} × {m} сигн. = {k}.', '{n} қайталау × {m} сигнал = {k}.', '{n} {n|repeat|repeats} × {m} signals = {k}.');
  RT('Сколько сигналов прозвучит по команде «для i от {n} до {m} включительно: подать сигнал»?', '«i {n}-ден {m}-ге дейін қоса алғанда: сигнал бер» командасы бойынша неше сигнал естіледі?',
    'How many signals will sound for the command “for i from {n} to {m} inclusive: beep”?');
  RT('{n} − {m} = {k}, но оба края входят в цикл: i = {v}.', '{n} − {m} = {k}, бірақ екі шеті де циклге кіреді: i = {v}.', '{n} − {m} = {k}, but both ends are included: i = {v}.');
  RT('Сигнал звучит для каждого i: {v}.', 'Сигнал әр i үшін естіледі: {v}.', 'The signal sounds for every i: {v}.');
  RT('i = {v} — это {n} {v2}.', 'i = {v} — бұл {n} қайталау.', 'i = {v} is {n} {n|repeat|repeats}.');
  RT('≥ включает равенство: {n} ≥ {m} — верно.', '≥ теңдікті қамтиды: {n} ≥ {m} — ақиқат.', '≥ includes equality: {n} ≥ {m} is true.');
  R('Знак > перепутан со знаком ≥', '> таңбасы ≥ таңбасымен шатастырылған', 'Mixed up > with ≥');
  RT('> не включает равенство: {n} > {m} — неверно.', '> теңдікті қамтымайды: {n} > {m} — жалған.', '> does not include equality: {n} > {m} is false.');
  R('Числа сравнены неверно', 'Сандар қате салыстырылды', 'The numbers were compared wrongly');
  RT('Сравните {n} и {m}: {k} больше {v}.', '{n} мен {m}-ді салыстырыңыз: {k} > {v}.', 'Compare {n} and {m}: {k} is greater than {v}.');
  RT('Сравните {n} и {m}: {k} меньше {v}.', '{n} мен {m}-ді салыстырыңыз: {k} < {v}.', 'Compare {n} and {m}: {k} is less than {v}.');
  RT('Зачёт дают при балле {v} {n}. Что получит ученик с {m} {v2}?', 'Сынақ {v} {n} балл болғанда қойылады. {m} балл жинаған оқушы не алады?',
    'A pass is given for a score {v} {n}. What does a student with {m} {m|point|points} get?');
  RT('{n} {v} {m} — верно, поэтому «{s}».', '{n} {v} {m} — ақиқат, сондықтан «{s}».', '{n} {v} {m} is true, so “{s}”.');
  RT('{n} {v} {m} — неверно, поэтому «{s}».', '{n} {v} {m} — жалған, сондықтан «{s}».', '{n} {v} {m} is false, so “{s}”.');

  // ---------- вход и мини-тест (js/onboarding.js) ----------
  R('Пропустить', 'Өткізіп жіберу', 'Skip');
  R('Вход', 'Кіру', 'Sign in');
  R('О тебе', 'Сен туралы', 'About you');
  R('Тест', 'Тест', 'Test');
  RT('Шаг {n} из {m}: {s}', 'Қадам {n}/{m}: {s}', 'Step {n} of {m}: {s}');
  R('Вход и мини-тест Noxel', 'Noxel: кіру және шағын тест', 'Noxel sign-in and mini test');
  R('Войти', 'Кіру', 'Sign in');
  R('Регистрация', 'Тіркелу', 'Sign up');
  R('Аккаунт', 'Аккаунт', 'Account');
  R('Почта', 'Пошта', 'Email');
  R('Пароль', 'Құпиясөз', 'Password');
  R('Не меньше 6 символов', 'Кемінде 6 таңба', 'At least 6 characters');
  R('Показать пароль', 'Құпиясөзді көрсету', 'Show password');
  R('Скрыть пароль', 'Құпиясөзді жасыру', 'Hide password');
  R('Создать аккаунт', 'Аккаунт ашу', 'Create account');
  R('Входим…', 'Кіріп жатырмыз…', 'Signing in…');
  R('Создаём аккаунт…', 'Аккаунт ашып жатырмыз…', 'Creating account…');
  R('Отправляем…', 'Жіберіп жатырмыз…', 'Sending…');
  R('Сохраняем…', 'Сақтап жатырмыз…', 'Saving…');
  R('Отправить письмо ещё раз', 'Хатты қайта жіберу', 'Send the email again');
  R('Письмо отправлено.', 'Хат жіберілді.', 'Email sent.');
  R('Забыл пароль?', 'Құпиясөзді ұмыттың ба?', 'Forgot your password?');
  R('Вход защищает hCaptcha', 'Кіруді hCaptcha қорғайды', 'Sign-in is protected by hCaptcha');
  R('Конфиденциальность', 'Құпиялылық', 'Privacy');
  R('Условия', 'Шарттар', 'Terms');
  R('или', 'немесе', 'or');
  R('Продолжить как гость', 'Қонақ ретінде жалғастыру', 'Continue as guest');
  R('Продолжить без аккаунта', 'Аккаунтсыз жалғастыру', 'Continue without an account');
  R('Привет! Я Нокс.', 'Сәлем! Мен Нокспын.', 'Hi! I’m Nox.');
  R('Войди, чтобы прогресс и уровень были с тобой на любом устройстве. Потом — мини-тест на 2 минуты.',
    'Прогресің мен деңгейің кез келген құрылғыда сенімен бірге болсын десең, кір. Сосын — 2 минуттық шағын тест.',
    'Sign in so your progress and level follow you to any device. Then a 2-minute mini test.');
  R('У меня уже есть код', 'Менде код бар', 'I already have a code');
  R('Код из письма', 'Хаттағы код', 'Code from the email');
  R('Подтвердить код', 'Кодты растау', 'Verify code');
  R('Проверяем…', 'Тексеріп жатырмыз…', 'Verifying…');
  R('Введи все цифры кода из письма.', 'Хаттағы кодтың барлық цифрын енгіз.', 'Enter all the digits from the email.');
  R('Код неверный или устарел. Проверь цифры или запроси новое письмо.', 'Код қате немесе мерзімі өткен. Цифрларды тексер немесе жаңа хат сұра.', 'The code is incorrect or expired. Check the digits or request a new email.');
  RT('Введи код из письма для {v}. Если в письме есть ссылка, можно открыть её.', '{v} поштасына келген кодты енгіз. Хатта сілтеме болса, оны да аша аласың.', 'Enter the code emailed to {v}. You can also open the link if the email includes one.');
  R('Пришлём письмо для смены пароля.', 'Құпиясөзді ауыстыру үшін хат жібереміз.', 'We’ll email you instructions to reset your password.');
  R('Прислать письмо', 'Хат жіберу', 'Send email');
  R('Проверь почту', 'Поштаңды тексер', 'Check your email');
  RT('Мы отправили письмо на {v}. Открой ссылку из него — и вход завершится.', 'Біз {v} адресіне хат жібердік. Ішіндегі сілтемені аш — кіру аяқталады.',
    'We sent an email to {v}. Open the link in it to finish signing in.');
  R('А пока пройди мини-тест — результат сохранится.', 'Әзірге шағын тесттен өт — нәтиже сақталады.', 'Meanwhile, take the mini test — the result will be saved.');
  R('Назад', 'Артқа', 'Back');
  R('К мини-тесту', 'Шағын тестке', 'To the mini test');
  R('Готово', 'Дайын', 'Done');
  R('Восстановить пароль', 'Құпиясөзді қалпына келтіру', 'Reset password');
  R('Пришлём ссылку, по которой можно задать новый пароль.', 'Жаңа құпиясөз орнатуға болатын сілтеме жібереміз.', 'We’ll send a link to set a new password.');
  R('Прислать ссылку', 'Сілтеме жіберу', 'Send link');
  RT('Ссылка отправлена на {v}.', 'Сілтеме {v} адресіне жіберілді.', 'Link sent to {v}.');
  R('Новый пароль', 'Жаңа құпиясөз', 'New password');
  R('Сохранить пароль', 'Құпиясөзді сақтау', 'Save password');
  R('Пароль обновлён.', 'Құпиясөз жаңартылды.', 'Password updated.');
  RT('Ты вошёл как {v}', 'Сен {v} ретінде кірдің', 'Signed in as {v}');
  R('Твой уровень', 'Сенің деңгейің', 'Your level');
  RT('{n} из {m} верно', '{m} сұрақтың {n}-і дұрыс', '{n} of {m} correct');
  RT('{n} из {m}', '{n}/{m}', '{n} of {m}');
  R('Мини-тест ещё не пройден.', 'Шағын тест әлі өтілмеген.', 'Mini test not taken yet.');
  R('Выйти', 'Шығу', 'Sign out');
  R('Пройти заново', 'Қайта өту', 'Retake');
  R('Пройти мини-тест', 'Шағын тесттен өту', 'Take the mini test');
  R('Насколько ты знаешь программирование?', 'Бағдарламалауды қаншалықты білесің?', 'How well do you know programming?');
  R('Только начинаю', 'Енді бастап жатырмын', 'Just starting');
  R('Ещё не писал код', 'Әлі код жазған жоқпын', 'Haven’t written code yet');
  R('Знаю основы', 'Негіздерін білемін', 'I know the basics');
  R('Переменные, print, if', 'Айнымалылар, print, if', 'Variables, print, if');
  R('Уверенно пишу', 'Сенімді жазамын', 'I code confidently');
  R('Циклы, списки, функции', 'Циклдер, тізімдер, функциялар', 'Loops, lists, functions');
  R('Решаю олимпиадные', 'Олимпиада есептерін шығарамын', 'I solve olympiad problems');
  R('Сортировки, рекурсия, сложность', 'Сұрыптау, рекурсия, күрделілік', 'Sorting, recursion, complexity');
  R('Как тебя зовут?', 'Атың кім?', 'What’s your name?');
  R('Например, Айгерим', 'Мысалы, Айгерім', 'For example, Aigerim');
  R('Класс', 'Сынып', 'Grade');
  R('7 вопросов · около 2 минут', '7 сұрақ · шамамен 2 минут', '7 questions · about 2 minutes');
  R('Выбери один вариант.', 'Бір нұсқаны таңда.', 'Choose one option.');
  R('Начать мини-тест', 'Шағын тестті бастау', 'Start the mini test');
  R('Правильный ответ:', 'Дұрыс жауап:', 'Correct answer:');
  R('Похоже, причина:', 'Себебі, шамасы:', 'Likely cause:');
  R('Неверно', 'Қате', 'Wrong');
  R('Не было', 'Болмады', 'Not reached');
  R('Темы теста', 'Тест тақырыптары', 'Test topics');
  R('Дальше темы сложнее — остановимся здесь.', 'Әрі қарай тақырыптар қиынырақ — осы жерде тоқтайық.', 'The next topics are harder — let’s stop here.');
  R('Узнать результат', 'Нәтижені білу', 'See the result');
  R('Новичок', 'Жаңадан бастаушы', 'Beginner');
  R('Базовый', 'Базалық', 'Basic');
  R('Уверенный', 'Сенімді', 'Confident');
  R('Продвинутый', 'Озық', 'Advanced');
  RT('Самооценка: {s}', 'Өзіңді бағалау: {s}', 'Self-assessment: {s}');
  R('Ты знаешь больше, чем думал.', 'Сен ойлағаныңнан көбірек білесің.', 'You know more than you thought.');
  R('Самооценка совпала с тестом.', 'Өзіңді бағалауың тестпен сәйкес келді.', 'Your self-assessment matches the test.');
  R('Начнём чуть раньше — так быстрее дойдём до сложного.', 'Сәл ертерек бастайық — қиын тақырыптарға осылай тезірек жетеміз.',
    'Let’s start a bit earlier — that way we’ll reach the hard topics faster.');
  R('Рекомендуем начать', 'Бастауға кеңес', 'Recommended start');
  R('Смотреть урок', 'Сабақты көру', 'Watch the lesson');
  R('Задачи: лёгкий уровень', 'Есептер: жеңіл деңгей', 'Problems: easy level');
  R('Задачи: средний уровень', 'Есептер: орташа деңгей', 'Problems: medium level');
  R('Задачи: сложный уровень', 'Есептер: қиын деңгей', 'Problems: hard level');
  RT('Результат сохранён в аккаунте {v}', 'Нәтиже {v} аккаунтында сақталды', 'Result saved to the account {v}');
  R('Результат сохранён на этом устройстве.', 'Нәтиже осы құрылғыда сақталды.', 'Result saved on this device.');
  R('Войти, чтобы не потерять его', 'Жоғалтпау үшін кір', 'Sign in to keep it');
  R('В 3D-мир', '3D әлемге', 'To the 3D world');
  RT('С возвращением! Уровень: {s}.', 'Қайта қош келдің! Деңгей: {s}.', 'Welcome back! Level: {s}.');
  R('Ты вышел из аккаунта.', 'Аккаунттан шықтың.', 'You signed out.');
  R('Аккаунт и уровень', 'Аккаунт және деңгей', 'Account and level');
  RT('Письмо отправлено на {v}. Подтверди почту и войди.', 'Хат {v} адресіне жіберілді. Поштаңды растап, кір.', 'Email sent to {v}. Confirm your address and sign in.');
  R('Без аккаунта прогресс хранится только на этом устройстве.', 'Аккаунтсыз прогресс тек осы құрылғыда сақталады.', 'Without an account, progress is stored only on this device.');
  RT('Уровень: {s}', 'Деңгей: {s}', 'Level: {s}');
  R('Войти или создать аккаунт', 'Кіру немесе аккаунт ашу', 'Sign in or create an account');
  RT('Почта подтверждена. Ты вошёл как {v}.', 'Пошта расталды. Сен {v} ретінде кірдің.', 'Email confirmed. Signed in as {v}.');
  R('Неверный email или пароль.', 'Email немесе құпиясөз қате.', 'Wrong email or password.');
  R('Почта ещё не подтверждена. Открой письмо от Noxel или отправь его ещё раз.', 'Пошта әлі расталмаған. Noxel жіберген хатты аш немесе оны қайта жібер.',
    'Your email isn’t confirmed yet. Open the email from Noxel or send it again.');
  R('Такой email уже зарегистрирован. Войди в аккаунт.', 'Бұл email тіркелген. Аккаунтқа кір.', 'This email is already registered. Sign in instead.');
  R('Пароль слишком простой. Сделай его длиннее и добавь цифры.', 'Құпиясөз тым қарапайым. Ұзағырақ жасап, сандар қос.', 'The password is too simple. Make it longer and add digits.');
  R('Проверь адрес почты.', 'Пошта адресін тексер.', 'Check the email address.');
  R('Слишком много попыток. Подожди минуту и попробуй снова.', 'Әрекет тым көп. Бір минут күтіп, қайта байқап көр.', 'Too many attempts. Wait a minute and try again.');
  R('Проверка закрыта. Нажми кнопку ещё раз.', 'Тексеру терезесі жабылды. Батырманы қайта бас.', 'The check was closed. Press the button again.');
  R('Проверка «я не робот» не прошла. Попробуй ещё раз.', '«Мен робот емеспін» тексеруі өтпеді. Қайта байқап көр.', 'The “I’m not a robot” check failed. Try again.');
  R('Регистрация по email сейчас выключена. Можно продолжить без аккаунта.', 'Email арқылы тіркелу қазір өшірулі. Аккаунтсыз жалғастыруға болады.',
    'Email sign-up is turned off right now. You can continue without an account.');
  R('Нет связи с сервером входа. Проверь интернет или продолжи без аккаунта.', 'Кіру серверімен байланыс жоқ. Интернетті тексер немесе аккаунтсыз жалғастыр.',
    'Can’t reach the sign-in server. Check your internet or continue without an account.');
  R('Ссылка из письма устарела. Войди или запроси новое письмо.', 'Хаттағы сілтеменің мерзімі өтті. Кір немесе жаңа хат сұра.', 'The email link has expired. Sign in or request a new email.');
  R('Не получилось войти. Попробуй ещё раз или продолжи без аккаунта.', 'Кіру сәтсіз болды. Қайта байқап көр немесе аккаунтсыз жалғастыр.',
    'Couldn’t sign in. Try again or continue without an account.');
  R('Введи пароль.', 'Құпиясөзді енгіз.', 'Enter your password.');
  R('Пароль — не меньше 6 символов.', 'Құпиясөз кемінде 6 таңбадан тұруы керек.', 'The password must be at least 6 characters.');
  R('Считает, что переменная не меняется', 'Айнымалы өзгермейді деп ойлайды', 'Thinks the variable doesn’t change');
  R('Склеивает числа, как строки', 'Сандарды жол сияқты жалғайды', 'Joins numbers like strings');
  R('Путает // с обычным делением /', '//-ні кәдімгі / бөлумен шатастырады', 'Confuses // with ordinary division /');
  R('Путает // и %', '// пен %-ті шатастырады', 'Mixes up // and %');
  R('Думает, что срабатывает самое точное условие', 'Ең дәл шарт орындалады деп ойлайды', 'Thinks the most specific condition wins');
  R('Думает, что выполняются все верные ветки', 'Барлық ақиқат тармақ орындалады деп ойлайды', 'Thinks every true branch runs');
  R('Думает, что range(4) — это 1, 2, 3, 4', 'range(4) — бұл 1, 2, 3, 4 деп ойлайды', 'Thinks range(4) is 1, 2, 3, 4');
  R('Считает повторы, а не сумму', 'Қосындыны емес, қайталау санын санайды', 'Counts the repeats, not the sum');
  R('Считает индексы с 1, а не с 0', 'Индекстерді 0-ден емес, 1-ден санайды', 'Counts indices from 1, not 0');
  R('Думает, что a[-1] — первый элемент', 'a[-1] — бірінші элемент деп ойлайды', 'Thinks a[-1] is the first element');
  R('Не заметил, что внутренний цикл зависит от i', 'Ішкі цикл i-ге тәуелді екенін байқамады', 'Missed that the inner loop depends on i');
  R('Думает, что range(i) включает само i', 'range(i) i-дің өзін қамтиды деп ойлайды', 'Thinks range(i) includes i itself');
  R('Складывает вместо умножения', 'Көбейтудің орнына қосады', 'Adds instead of multiplying');
  R('Не разворачивает рекурсивные вызовы', 'Рекурсивті шақыруларды ашып шықпайды', 'Doesn’t unfold the recursive calls');
  R('Сначала x = 5, потом в x записали 5 + 3 = 8.', 'Алдымен x = 5, сосын x-ке 5 + 3 = 8 жазылды.', 'First x = 5, then x gets 5 + 3 = 8.');
  R('17 // 5 = 3 — целая часть, 17 % 5 = 2 — остаток: 17 = 5 · 3 + 2.', '17 // 5 = 3 — бүтін бөлігі, 17 % 5 = 2 — қалдық: 17 = 5 · 3 + 2.',
    '17 // 5 = 3 is the whole part, 17 % 5 = 2 is the remainder: 17 = 5 · 3 + 2.');
  R('t > 10 уже верно, поэтому работает первая ветка, а elif и else пропускаются.', 't > 10 ақиқат, сондықтан бірінші тармақ орындалады, ал elif пен else өткізіледі.',
    't > 10 is already true, so the first branch runs and elif and else are skipped.');
  R('range(4) даёт 0, 1, 2, 3, поэтому s = 0 + 1 + 2 + 3 = 6.', 'range(4) 0, 1, 2, 3 береді, сондықтан s = 0 + 1 + 2 + 3 = 6.', 'range(4) gives 0, 1, 2, 3, so s = 0 + 1 + 2 + 3 = 6.');
  R('Индексы начинаются с 0: a[1] = 7, а a[-1] — последний элемент, 9. 7 + 9 = 16.', 'Индекстер 0-ден басталады: a[1] = 7, ал a[-1] — соңғы элемент, 9. 7 + 9 = 16.',
    'Indices start at 0: a[1] = 7, and a[-1] is the last element, 9. 7 + 9 = 16.');
  R('При i = 0, 1, 2 внутренний цикл делает 0, 1 и 2 шага: 0 + 1 + 2 = 3.', 'i = 0, 1, 2 болғанда ішкі цикл 0, 1 және 2 қадам жасайды: 0 + 1 + 2 = 3.',
    'For i = 0, 1, 2 the inner loop makes 0, 1 and 2 steps: 0 + 1 + 2 = 3.');

  R('Мой профиль', 'Менің профилім', 'My profile');
  R('Имя в игре', 'Ойындағы атың', 'Display name');
  R('Аватар Нокса', 'Нокс аватары', 'Nox avatar');
  R('О себе', 'Өзім туралы', 'About me');
  R('Радость', 'Қуаныш', 'Happy');
  R('Раздумье', 'Ойлану', 'Thoughtful');
  R('Восторг', 'Шаттық', 'Excited');
  R('Игра', 'Ойын', 'Playful');
  R('Победа', 'Жеңіс', 'Celebrating');
  R('Удивление', 'Таңғалу', 'Curious');
  R('Сохранить профиль', 'Профильді сақтау', 'Save profile');
  R('Профиль сохранён в аккаунте.', 'Профиль аккаунтта сақталды.', 'Profile saved to your account.');
  R('Профиль сохранён на устройстве.', 'Профиль құрылғыда сақталды.', 'Profile saved on this device.');
  R('Не удалось сохранить профиль. Попробуй ещё раз.', 'Профиль сақталмады. Қайталап көр.', 'Could not save your profile. Try again.');
  R('Войди с почтой и паролем для синхронизации.', 'Синхрондау үшін пошта және құпиясөзбен кір.', 'Sign in with email and password to sync.');
  R('Подтверди почту, затем задай пароль. Прогресс останется в этом аккаунте.', 'Поштаңды растап, құпиясөз орнат. Жетістіктерің осы аккаунтта сақталады.', 'Confirm your email, then set a password to keep this account’s progress.');

  window.NOXEL_I18N = { exact: exact, templates: templates, html: html };
})();
