// AlgoQuest — ядро тренажёра для ESP32 (порт js/quiz.js, diagnosis.js, bkt.js,
// generator.js, ml.js, trace.js). Чистый C++ без Arduino — можно тестировать на ПК.
// Логика совпадает с веб-версией 1:1, включая ГПСЧ mulberry32: при одном seed
// генерируются те же задачи, что и в браузере.
#pragma once
#include <stdint.h>
#include <math.h>
#include <string>
#include <vector>
#include <algorithm>

namespace aq {

// ---------------------------------------------------------------- язык / тіл / language
enum Lang { RU = 0, KK = 1, EN = 2 };
inline int& lang() { static int l = RU; return l; }
inline const char* T(const char* ru, const char* kk, const char* en) { return lang() == RU ? ru : lang() == KK ? kk : en; }
inline std::string Ts(const std::string& ru, const std::string& kk, const std::string& en) { return lang() == RU ? ru : lang() == KK ? kk : en; }

// ---------------------------------------------------------------- навыки
enum Skill { ASSIGN = 0, LOOP = 1, COMPARE = 2, SKILL_COUNT = 3 };
inline const char* skillName(int s) {
  static const char* const N[3][SKILL_COUNT] = {
    { "Присваивание", "Циклы", "Сравнения" },
    { "Меншіктеу", "Циклдер", "Салыстыру" },
    { "Assignment", "Loops", "Comparison" } };
  return N[lang()][s];
}
inline const char* PASS() { return T("Зачёт", "Өтті", "Pass"); }
inline const char* FAIL() { return T("Незачёт", "Өтпеді", "Fail"); }

// ---------------------------------------------------------------- заблуждения
enum MisCode {
  MC_NONE = -1,
  ASSIGN_NO_CHANGE, ASSIGN_WRONG_OP,
  LOOP_ONCE, LOOP_OFF_BY_ONE,
  COMPARE_STRICT, COMPARE_INCLUSIVE, COMPARE_MISREAD,
  ASSIGN_LINKED, ASSIGN_ORDER,
  MC_COUNT
};

struct Misconception {
  int code = MC_NONE;
  std::string title, hint;
  bool valid() const { return code >= 0; }
};

inline Misconception mis(int code, const std::string& title, const std::string& hint) {
  Misconception m; m.code = code; m.title = title; m.hint = hint; return m;
}

inline std::string S(int v) { return std::to_string(v); }

// ---------------------------------------------------------------- задача
enum TaskType { T_ASSIGN, T_LOOP, T_COMPARE, T_COPY, T_SWAP };

struct Task {
  int id = 0;               // 1..3 — карточки задания, 0 — сгенерированная задача
  bool generated = false;   // в JS у таких задач есть поле misconceptions
  Skill skill = ASSIGN;
  TaskType type = T_ASSIGN;
  // assign; T_COPY: a = a, b = a, a = k;  T_SWAP: x = a, y = k, x = y, y = x
  int a = 0, nOps = 0; char opsOp[2] = { '+', '+' }; int opsVal[2] = { 0, 0 };
  // loop (from/to = 0 — обычный «повторить n раз»)
  int n = 0, k = 0, from = 0, to = 0;
  bool sum = false;          // «s = s + k» вместо сигналов
  // compare: ge — со знаком равенства (≥ / ≤), less — «меньше» (≤ / <), иначе «больше» (≥ / >)
  bool ge = true, less = false; int t = 0, score = 0;

  std::string q, explain, answer;
  int nOpts = 0;
  std::string options[3];
  Misconception mis[3];     // заблуждение для каждого неверного варианта

  int indexOf(const std::string& o) const {
    for (int i = 0; i < nOpts; i++) if (options[i] == o) return i;
    return -1;
  }
  int answerIndex() const { return indexOf(answer); }
  void setMis(const std::string& option, const Misconception& m) {
    int i = indexOf(option);
    if (i >= 0) mis[i] = m;
  }
};

// ---------------------------------------------------------------- карточки задания
inline std::vector<Task> makeCards() {
  std::vector<Task> c(3);

  c[0].id = 1; c[0].skill = ASSIGN; c[0].type = T_ASSIGN;
  c[0].a = 3; c[0].nOps = 1; c[0].opsOp[0] = '+'; c[0].opsVal[0] = 2;
  c[0].q = T("x = 3, затем x = x + 2. Чему равно x?",
             "x = 3, содан кейін x = x + 2. x неге тең?",
             "x = 3, then x = x + 2. What is x?");
  c[0].nOpts = 3; c[0].options[0] = "3"; c[0].options[1] = "5"; c[0].options[2] = "6";
  c[0].answer = "5";
  c[0].explain = T("К прежнему значению 3 прибавили 2.",
                   "Бұрынғы 3 мәніне 2 қосылды.",
                   "2 was added to the old value 3.");
  c[0].setMis("3", mis(ASSIGN_NO_CHANGE,
    T("Кажется, что присваивание не меняет переменную",
      "Меншіктеу айнымалыны өзгертпейді деп ойлайсыз",
      "Thinking assignment doesn't change the variable"),
    T("Команда x = x + 2 читается справа налево: сначала считаем x + 2 = 5, потом кладём 5 обратно в x. Старое значение 3 заменяется.",
      "x = x + 2 командасы оңнан солға оқылады: алдымен x + 2 = 5 есептейміз, содан кейін 5-ті қайтадан x-ке саламыз. Ескі 3 мәні ауыстырылады.",
      "x = x + 2 is read right to left: first compute x + 2 = 5, then store 5 back into x. The old value 3 is replaced.")));
  c[0].setMis("6", mis(ASSIGN_WRONG_OP,
    T("Перепутана операция или ответ угадан",
      "Амал шатастырылды немесе жауап кездейсоқ таңдалды",
      "Mixed up the operation or guessed"),
    T("В команде стоит «+», а не «×»: 3 + 2 = 5. Проверьте операцию перед вычислением.",
      "Командада «×» емес, «+» тұр: 3 + 2 = 5. Есептеудің алдында амалды тексеріңіз.",
      "The command has «+», not «×»: 3 + 2 = 5. Check the operation before calculating.")));

  c[1].id = 2; c[1].skill = LOOP; c[1].type = T_LOOP;
  c[1].n = 4; c[1].k = 1;
  c[1].q = T("Сколько раз прозвучит сигнал по команде «повторить 4 раза: подать сигнал»?",
             "«4 рет қайтала: сигнал бер» командасы бойынша сигнал неше рет естіледі?",
             "How many times will the signal sound for «repeat 4 times: beep»?");
  c[1].nOpts = 3; c[1].options[0] = "1"; c[1].options[1] = "3"; c[1].options[2] = "4";
  c[1].answer = "4";
  c[1].explain = T("На каждом из четырёх повторов звучит один сигнал.",
                   "Төрт қайталаудың әрқайсысында бір сигнал естіледі.",
                   "One beep sounds on each of the four repeats.");
  c[1].setMis("1", mis(LOOP_ONCE,
    T("Кажется, что тело цикла выполняется один раз",
      "Цикл денесі бір рет орындалады деп ойлайсыз",
      "Thinking the loop body runs only once"),
    T("«Повторить 4 раза» значит, что команда внутри выполнится на каждом из четырёх повторов, а не один раз.",
      "«4 рет қайтала» дегені ішіндегі команда бір рет емес, төрт қайталаудың әрқайсысында орындалады деген сөз.",
      "«Repeat 4 times» means the command inside runs on each of the four repeats, not just once.")));
  c[1].setMis("3", mis(LOOP_OFF_BY_ONE,
    T("Ошибка на единицу (off-by-one)", "Бірге қателесу (off-by-one)", "Off-by-one error"),
    T("Посчитайте повторы по одному: 1-й, 2-й, 3-й, 4-й. На каждом — сигнал, значит, сигналов 4.",
      "Қайталауларды бір-бірлеп санаңыз: 1-ші, 2-ші, 3-ші, 4-ші. Әрқайсысында — сигнал, демек сигнал 4.",
      "Count the repeats one by one: 1st, 2nd, 3rd, 4th. Each has a beep, so there are 4 beeps.")));

  c[2].id = 3; c[2].skill = COMPARE; c[2].type = T_COMPARE;
  c[2].ge = true; c[2].t = 70; c[2].score = 70;
  c[2].q = T("Зачёт дают при балле ≥ 70. Что получит ученик с 70 баллами?",
             "Сынақ ≥ 70 балл болғанда қойылады. 70 балл жинаған оқушы не алады?",
             "A pass is given for a score ≥ 70. What does a student with 70 points get?");
  c[2].nOpts = 2; c[2].options[0] = PASS(); c[2].options[1] = FAIL();
  c[2].answer = PASS();
  c[2].explain = T("Знак ≥ включает равенство.", "≥ белгісі теңдікті де қамтиды.", "The ≥ sign includes equality.");
  c[2].setMis(FAIL(), mis(COMPARE_STRICT,
    T("Знак ≥ перепутан со знаком >", "≥ белгісі > белгісімен шатастырылды", "Mixed up ≥ with >"),
    T("≥ читается «больше или равно». 70 ≥ 70 — верно, поэтому 70 баллов дают зачёт. А вот 69 ≥ 70 — неверно.",
      "≥ «үлкен немесе тең» деп оқылады. 70 ≥ 70 — дұрыс, сондықтан 70 балл сынақтан өтуге жетеді. Ал 69 ≥ 70 — дұрыс емес.",
      "≥ reads «greater than or equal». 70 ≥ 70 is true, so 70 points is a pass. But 69 ≥ 70 is false.")));
  return c;
}

inline const std::vector<Task>& CARDS() {
  static std::vector<Task> cards[3];
  if (cards[lang()].empty()) cards[lang()] = makeCards();
  return cards[lang()];
}
inline const Task& cardById(int id) { return CARDS()[id - 1]; }

// ---------------------------------------------------------------- квиз (js/quiz.js)
enum Phase { QUESTION, FEEDBACK, RESULT };

struct LogEntry { int round, taskIdx; std::string selected; bool correct; };
struct RoundResult { int round, correct, total; };

// Тренировка: набор задач (tasks) и очередь индексов. Повтор — только неверные.
struct Game {
  std::vector<Task> tasks = CARDS();
  Phase phase = QUESTION;
  int round = 0;
  std::vector<int> queue{ 0, 1, 2 };
  int idx = 0;
  int selected = -1;          // индекс варианта, -1 — не выбран
  bool lastCorrect = false;
  int roundCorrect = 0;
  std::vector<int> wrong;
  std::vector<RoundResult> history;
  std::vector<LogEntry> log;

  void setTasks(const std::vector<Task>& t) {
    tasks = t; queue.clear();
    for (int i = 0; i < (int)t.size(); i++) queue.push_back(i);
  }
  const Task& current() const { return tasks[queue[idx]]; }

  void select(int option) {
    if (phase != QUESTION) return;
    if (option < 0 || option >= current().nOpts) return;
    selected = option;
  }
  // Засчитывается один раз: после подтверждения фаза уже FEEDBACK.
  void confirm() {
    if (phase != QUESTION || selected < 0) return;
    const Task& task = current();
    bool correct = task.options[selected] == task.answer;
    phase = FEEDBACK;
    lastCorrect = correct;
    if (correct) roundCorrect++; else wrong.push_back(queue[idx]);
    log.push_back({ round, queue[idx], task.options[selected], correct });
  }
  void next() {
    if (phase != FEEDBACK) return;
    if (idx + 1 < (int)queue.size()) { phase = QUESTION; idx++; selected = -1; return; }
    phase = RESULT; selected = -1;
    history.push_back({ round, roundCorrect, (int)queue.size() });
  }
  void startRetry() {
    if (phase != RESULT || wrong.empty()) return;
    phase = QUESTION; round++; queue = wrong; idx = 0; selected = -1; roundCorrect = 0; wrong.clear();
  }
  bool finished() const { return phase == RESULT && wrong.empty(); }
};

inline std::string roundLabel(int round) {
  return round == 0 ? std::string(T("Основная попытка", "Негізгі әрекет", "Main attempt"))
                    : T("Повтор № ", "Қайталау № ", "Retry #") + S(round);
}

// ---------------------------------------------------------------- диагностика
inline Misconception causeOf(const Task& t, const std::string& selected) {
  if (selected == t.answer) return Misconception();
  int i = t.indexOf(selected);
  return i >= 0 ? t.mis[i] : Misconception();
}

struct CauseCount { Misconception m; int count; };

// Сводка по логу ответов: какие заблуждения встречались и сколько раз.
inline std::vector<CauseCount> summarize(const Game& g) {
  std::vector<CauseCount> out;
  for (const LogEntry& e : g.log) {
    if (e.correct) continue;
    Misconception m = causeOf(g.tasks[e.taskIdx], e.selected);
    if (!m.valid()) continue;
    bool found = false;
    for (CauseCount& c : out) if (c.m.code == m.code) { c.count++; found = true; break; }
    if (!found) out.push_back({ m, 1 });
  }
  std::stable_sort(out.begin(), out.end(), [](const CauseCount& a, const CauseCount& b) { return a.count > b.count; });
  return out;
}

// ---------------------------------------------------------------- BKT (js/bkt.js)
struct BktParams { double L0 = 0.3, T = 0.15, S = 0.1, R = 0.8, G = 0.5; };

inline double bktUpdate(double pL, bool correct, const BktParams& p) {
  double post = correct
    ? (pL * (1 - p.S)) / (pL * (1 - p.S) + (1 - pL) * p.G)
    : (pL * p.S) / (pL * p.S + (1 - pL) * (1 - p.G));
  return post + (1 - post) * p.T;
}

// Повтор задачи, ответ на которую уже показан: ученик с вероятностью R помнит ответ.
inline BktParams afterReveal(BktParams p) {
  p.G = p.R + (1 - p.R) * p.G;
  p.S = (1 - p.R) * p.S;
  return p;
}

// ---------------------------------------------------------------- генератор (js/generator.js)
// mulberry32 — побитово совпадает с JS-версией.
struct Rng {
  uint32_t a;
  explicit Rng(uint32_t seed) : a(seed) {}
  double operator()() {
    a += 0x6D2B79F5u;
    uint32_t t = a;
    t = (t ^ (t >> 15)) * (t | 1u);
    t ^= t + (t ^ (t >> 7)) * (t | 61u);
    return (double)(t ^ (t >> 14)) / 4294967296.0;
  }
};

inline int rint(Rng& r, int mn, int mx) { return mn + (int)floor(r() * (mx - mn + 1)); }

inline void shuffle3(std::string* a, int n, Rng& r) {
  for (int i = n - 1; i > 0; i--) {
    int j = (int)floor(r() * (i + 1));
    std::swap(a[i], a[j]);
  }
}

inline const char* plural(int n, const char* one, const char* few, const char* many) {
  int d = n % 10, h = n % 100;
  if (d == 1 && h != 11) return one;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
  return many;
}
inline const char* plEn(int n, const char* one, const char* other) { return n == 1 ? one : other; }

inline std::string listFrom(int from, int n) {
  std::string list;
  for (int i = 0; i < n; i++) list += (i ? ", " : "") + S(from + i);
  return list;
}

inline Misconception misNoChange(const std::string& ruHint, const std::string& kkHint, const std::string& enHint) {
  return mis(ASSIGN_NO_CHANGE, T("Кажется, что присваивание не меняет переменную",
                                 "Меншіктеу айнымалыны өзгертпейді деп ойлайсыз",
                                 "Thinking assignment doesn't change the variable"), Ts(ruHint, kkHint, enHint));
}
inline const char* titleLoopOnce() {
  return T("Кажется, что тело цикла выполняется один раз", "Цикл денесі бір рет орындалады деп ойлайсыз", "Thinking the loop body runs only once");
}
inline const char* titleOffByOne() { return T("Ошибка на единицу (off-by-one)", "Бірге қателесу (off-by-one)", "Off-by-one error"); }

inline Task genAssignChain(Rng& r) {
  int a = rint(r, 2, 9), b = rint(r, 2, 9), c = rint(r, 2, 9);
  Task t; t.generated = true; t.skill = ASSIGN; t.type = T_ASSIGN;
  t.a = a; t.nOps = 2; t.opsOp[0] = '+'; t.opsVal[0] = b; t.opsOp[1] = '+'; t.opsVal[1] = c;
  t.answer = S(a + b + c);
  t.q = "x = " + S(a) + T(", затем x = x + ", ", содан кейін x = x + ", ", then x = x + ") + S(b) +
        T(", затем x = x + ", ", содан кейін x = x + ", ", then x = x + ") + S(c) + T(". Чему равно x?", ". x неге тең?", ". What is x?");
  t.nOpts = 3; t.options[0] = t.answer; t.options[1] = S(a); t.options[2] = S(a + b);
  shuffle3(t.options, 3, r);
  std::string chain = S(a) + " → " + S(a + b) + " → " + S(a + b + c) + ".";
  Misconception m = misNoChange("x меняется после каждой команды: " + chain,
                                "x әр командадан кейін өзгереді: " + chain,
                                "x changes after every command: " + chain);
  t.setMis(S(a), m); t.setMis(S(a + b), m);
  t.explain = S(a) + " + " + S(b) + " = " + S(a + b) + T(", затем ", ", содан кейін ", ", then ") + S(a + b) + " + " + S(c) + " = " + t.answer + ".";
  return t;
}

inline Task genAssign(Rng& r, int focus) {
  if (focus == ASSIGN_NO_CHANGE) return genAssignChain(r);
  int a = rint(r, 2, 9), b = rint(r, 3, 9);   // b ≥ 3: a, a+b и a·b различны
  bool mul = focus == ASSIGN_WRONG_OP && r() < 0.5;
  std::string op = mul ? "×" : "+", other = mul ? "+" : "×";
  int res = mul ? a * b : a + b;
  int swapped = mul ? a + b : a * b;
  Task t; t.generated = true; t.skill = ASSIGN; t.type = T_ASSIGN;
  t.a = a; t.nOps = 1; t.opsOp[0] = mul ? '*' : '+'; t.opsVal[0] = b;
  t.q = "x = " + S(a) + T(", затем x = x ", ", содан кейін x = x ", ", then x = x ") + op + " " + S(b) + T(". Чему равно x?", ". x неге тең?", ". What is x?");
  t.answer = S(res);
  t.nOpts = 3; t.options[0] = S(res); t.options[1] = S(a); t.options[2] = S(swapped);
  shuffle3(t.options, 3, r);
  std::string calc = "x " + op + " " + S(b) + " = " + S(res);
  t.setMis(S(a), misNoChange("Сначала считаем " + calc + ", потом записываем результат обратно в x.",
                             "Алдымен " + calc + " есептейміз, содан кейін нәтижені қайтадан x-ке жазамыз.",
                             "First compute " + calc + ", then write the result back into x."));
  std::string ex = S(a) + " " + op + " " + S(b) + " = " + S(res) + ".";
  t.setMis(S(swapped), mis(ASSIGN_WRONG_OP, T("Перепутана операция", "Амал шатастырылды", "Mixed up the operation"),
    Ts("В команде «" + op + "», а не «" + other + "»: " + ex,
       "Командада «" + other + "» емес, «" + op + "» тұр: " + ex,
       "The command has «" + op + "», not «" + other + "»: " + ex)));
  t.explain = mul ? Ts("Прежнее значение " + S(a) + " умножили на " + S(b) + ": x = " + S(res) + ".",
                       "Бұрынғы " + S(a) + " мәні " + S(b) + " санына көбейтілді: x = " + S(res) + ".",
                       "The old value " + S(a) + " was multiplied by " + S(b) + ": x = " + S(res) + ".")
                  : Ts("К прежнему значению " + S(a) + " прибавили " + S(b) + ": x = " + S(res) + ".",
                       "Бұрынғы " + S(a) + " мәніне " + S(b) + " қосылды: x = " + S(res) + ".",
                       S(b) + " was added to the old value " + S(a) + ": x = " + S(res) + ".");
  return t;
}

inline Task genLoopRange(Rng& r) {
  int n = rint(r, 3, 6), from = rint(r, 2, 5), to = from + n - 1;
  std::string list = listFrom(from, n);
  Task t; t.generated = true; t.skill = LOOP; t.type = T_LOOP;
  t.n = n; t.k = 1; t.from = from; t.to = to;
  t.q = Ts("Сколько сигналов прозвучит по команде «для i от " + S(from) + " до " + S(to) + " включительно: подать сигнал»?",
           "«i = " + S(from) + " ... " + S(to) + " үшін (екі шеті де кіреді): сигнал бер» командасы бойынша неше сигнал естіледі?",
           "How many beeps will sound for «for i from " + S(from) + " to " + S(to) + " inclusive: beep»?");
  t.answer = S(n);
  t.nOpts = 3; t.options[0] = t.answer; t.options[1] = S(n - 1); t.options[2] = "1";
  shuffle3(t.options, 3, r);
  std::string diff = S(to) + " − " + S(from) + " = " + S(n - 1);
  t.setMis(S(n - 1), mis(LOOP_OFF_BY_ONE, titleOffByOne(),
    Ts(diff + ", но оба края входят в цикл: i = " + list + ".",
       diff + ", бірақ екі шеті де циклге кіреді: i = " + list + ".",
       diff + ", but both ends are inside the loop: i = " + list + ".")));
  t.setMis("1", mis(LOOP_ONCE, titleLoopOnce(),
    Ts("Сигнал звучит для каждого i: " + list + ".", "Сигнал әр i үшін естіледі: " + list + ".", "A beep sounds for every i: " + list + ".")));
  t.explain = Ts("i = " + list + " — это " + S(n) + " " + plural(n, "повтор", "повтора", "повторов") + ".",
                 "i = " + list + " — бұл " + S(n) + " қайталау.",
                 "i = " + list + " — that is " + S(n) + " " + plEn(n, "repeat", "repeats") + ".");
  return t;
}

inline Task genLoop(Rng& r, int focus) {
  if (focus == LOOP_OFF_BY_ONE) return genLoopRange(r);
  int n = rint(r, 3, 7);                                       // n ≥ 3: k ≠ (n−1)·k
  int k = focus == LOOP_ONCE ? rint(r, 2, 4) : rint(r, 1, 3);
  Task t; t.generated = true; t.skill = LOOP; t.type = T_LOOP;
  t.n = n; t.k = k;
  t.q = Ts("Сколько сигналов прозвучит по команде «повторить " + S(n) + " " + plural(n, "раз", "раза", "раз") + ": " +
             (k == 1 ? std::string("подать сигнал") : "подать сигнал " + S(k) + " раза") + "»?",
           "«" + S(n) + " рет қайтала: " + (k == 1 ? std::string("сигнал бер") : S(k) + " рет сигнал бер") +
             "» командасы бойынша неше сигнал естіледі?",
           "How many beeps will sound for «repeat " + S(n) + " times: " + (k == 1 ? std::string("beep") : "beep " + S(k) + " times") + "»?");
  t.answer = S(n * k);
  t.nOpts = 3; t.options[0] = t.answer; t.options[1] = S(k); t.options[2] = S((n - 1) * k);
  shuffle3(t.options, 3, r);
  t.setMis(S(k), mis(LOOP_ONCE, titleLoopOnce(),
    Ts("Тело цикла выполняется на каждом из " + S(n) + " повторов.",
       "Цикл денесі " + S(n) + " қайталаудың әрқайсысында орындалады.",
       "The loop body runs on each of the " + S(n) + " repeats.")));
  t.setMis(S((n - 1) * k), mis(LOOP_OFF_BY_ONE, titleOffByOne(),
    Ts("Повторов ровно " + S(n) + ", не " + S(n - 1) + ". Посчитайте их по одному.",
       "Қайталау дәл " + S(n) + ", " + S(n - 1) + " емес. Оларды бір-бірлеп санаңыз.",
       "There are exactly " + S(n) + " repeats, not " + S(n - 1) + ". Count them one by one.")));
  t.explain = Ts(S(n) + " " + plural(n, "повтор", "повтора", "повторов") + " × " + S(k) + " сигн. = " + S(n * k) + ".",
                 S(n) + " қайталау × " + S(k) + " сигнал = " + S(n * k) + ".",
                 S(n) + " repeats × " + S(k) + " " + plEn(k, "beep", "beeps") + " = " + S(n * k) + ".");
  return t;
}

inline bool cmpPass(const Task& t, int sc) {
  if (t.less) return t.ge ? sc <= t.t : sc < t.t;
  return t.ge ? sc >= t.t : sc > t.t;
}
inline std::string cmpSign(const Task& t) { return t.less ? (t.ge ? "≤" : "<") : (t.ge ? "≥" : ">"); }

// less = false: «зачёт при балле ≥ / > t»;  less = true: «зачёт, если ошибок ≤ / < t».
inline Task genCompareKind(Rng& r, int focus, bool less) {
  bool ge = focus == COMPARE_STRICT ? true : focus == COMPARE_INCLUSIVE ? false : r() < 0.5;
  int t0 = less ? rint(r, 2, 6) : rint(r, 50, 90);
  // Граничные случаи: t − 1, t, t + 1. Путаницу «с равенством / без» ловит только score = t.
  int score;
  if (focus == COMPARE_STRICT || focus == COMPARE_INCLUSIVE) score = t0;
  else if (focus == COMPARE_MISREAD) score = t0 + (r() < 0.5 ? -1 : 1);
  else score = t0 + rint(r, -1, 1);
  Task t; t.generated = true; t.skill = COMPARE; t.type = T_COMPARE;
  t.ge = ge; t.less = less; t.t = t0; t.score = score;
  bool pass = cmpPass(t, score);
  std::string sign = cmpSign(t), strictSign = less ? "<" : ">", eqSign = less ? "≤" : "≥";
  t.answer = pass ? PASS() : FAIL();
  std::string wrong = pass ? FAIL() : PASS();
  t.nOpts = 2; t.options[0] = PASS(); t.options[1] = FAIL();
  std::string st = S(score) + " " + sign + " " + S(t0);
  Misconception m;
  if (score == t0) {
    m = ge ? mis(COMPARE_STRICT, Ts("Знак " + eqSign + " перепутан со знаком " + strictSign, eqSign + " белгісі " + strictSign + " белгісімен шатастырылды", "Mixed up " + eqSign + " with " + strictSign),
                 Ts(eqSign + " включает равенство: " + st + " — верно.", eqSign + " теңдікті қамтиды: " + st + " — дұрыс.", eqSign + " includes equality: " + st + " is true."))
           : mis(COMPARE_INCLUSIVE, Ts("Знак " + strictSign + " перепутан со знаком " + eqSign, strictSign + " белгісі " + eqSign + " белгісімен шатастырылды", "Mixed up " + strictSign + " with " + eqSign),
                 Ts(strictSign + " не включает равенство: " + st + " — неверно.", strictSign + " теңдікті қамтымайды: " + st + " — дұрыс емес.", strictSign + " does not include equality: " + st + " is false."));
  } else {
    bool more = score > t0;
    m = mis(COMPARE_MISREAD, T("Числа сравнены неверно", "Сандар қате салыстырылды", "The numbers were compared wrongly"),
      Ts("Сравните " + S(score) + " и " + S(t0) + ": " + S(score) + " " + (more ? "больше" : "меньше") + " " + S(t0) + ".",
         S(score) + " мен " + S(t0) + " салыстырыңыз: " + S(score) + " саны " + S(t0) + " санынан " + (more ? "үлкен" : "кіші") + ".",
         "Compare " + S(score) + " and " + S(t0) + ": " + S(score) + " is " + (more ? "greater" : "less") + " than " + S(t0) + "."));
  }
  t.setMis(wrong, m);
  if (!less)
    t.q = Ts("Зачёт дают при балле " + sign + " " + S(t0) + ". Что получит ученик с " + S(score) + " " +
               plural(score, "баллом", "баллами", "баллами") + "?",
             "Сынақ " + sign + " " + S(t0) + " балл болғанда қойылады. " + S(score) + " балл жинаған оқушы не алады?",
             "A pass is given for a score " + sign + " " + S(t0) + ". What does a student with " + S(score) + " " +
               plEn(score, "point", "points") + " get?");
  else
    t.q = Ts("Зачёт дают, если ошибок " + sign + " " + S(t0) + ". Что получит ученик с " + S(score) + " " +
               plural(score, "ошибкой", "ошибками", "ошибками") + "?",
             "Сынақ қате саны " + sign + " " + S(t0) + " болса қойылады. " + S(score) + " қате жіберген оқушы не алады?",
             "A pass is given if mistakes " + sign + " " + S(t0) + ". What does a student with " + S(score) + " " +
               plEn(score, "mistake", "mistakes") + " get?");
  t.explain = st + " — " + Ts(pass ? "верно" : "неверно", pass ? "дұрыс" : "дұрыс емес", pass ? "true" : "false") +
              Ts(", поэтому «", ", сондықтан «", ", so «") + t.answer + "».";
  return t;
}
inline Task genCompare(Rng& r, int focus) { return genCompareKind(r, focus, false); }

// ---- новые виды задач ----

// x = a, затем x = x − b
inline Task genAssignSub(Rng& r) {
  int a = rint(r, 8, 15), b = rint(r, 2, 6), res = a - b;
  Task t; t.generated = true; t.skill = ASSIGN; t.type = T_ASSIGN;
  t.a = a; t.nOps = 1; t.opsOp[0] = '-'; t.opsVal[0] = b;
  t.q = "x = " + S(a) + T(", затем x = x − ", ", содан кейін x = x − ", ", then x = x − ") + S(b) + T(". Чему равно x?", ". x неге тең?", ". What is x?");
  t.answer = S(res);
  t.nOpts = 3; t.options[0] = S(res); t.options[1] = S(a); t.options[2] = S(a + b);
  shuffle3(t.options, 3, r);
  std::string calc = "x − " + S(b) + " = " + S(res);
  t.setMis(S(a), misNoChange("Сначала считаем " + calc + ", потом записываем результат обратно в x.",
                             "Алдымен " + calc + " есептейміз, содан кейін нәтижені қайтадан x-ке жазамыз.",
                             "First compute " + calc + ", then write the result back into x."));
  std::string ex = S(a) + " − " + S(b) + " = " + S(res) + ".";
  t.setMis(S(a + b), mis(ASSIGN_WRONG_OP, T("Перепутана операция", "Амал шатастырылды", "Mixed up the operation"),
    Ts("В команде «−», а не «+»: " + ex, "Командада «+» емес, «−» тұр: " + ex, "The command has «−», not «+»: " + ex)));
  t.explain = Ts("Из прежнего значения " + S(a) + " вычли " + S(b) + ": x = " + S(res) + ".",
                 "Бұрынғы " + S(a) + " мәнінен " + S(b) + " алынды: x = " + S(res) + ".",
                 S(b) + " was subtracted from the old value " + S(a) + ": x = " + S(res) + ".");
  return t;
}

// a = A, b = a, a = C. Чему равно b?
inline Task genAssignCopy(Rng& r) {
  int A = rint(r, 2, 9), C = rint(r, 2, 8);
  if (C >= A) C++;                                    // C ≠ A
  Task t; t.generated = true; t.skill = ASSIGN; t.type = T_COPY;
  t.a = A; t.k = C;
  t.q = Ts("a = " + S(A) + ", затем b = a, затем a = " + S(C) + ". Чему равно b?",
           "a = " + S(A) + ", содан кейін b = a, содан кейін a = " + S(C) + ". b неге тең?",
           "a = " + S(A) + ", then b = a, then a = " + S(C) + ". What is b?");
  t.answer = S(A);
  t.nOpts = 3; t.options[0] = S(A); t.options[1] = S(C); t.options[2] = S(A + C);
  shuffle3(t.options, 3, r);
  Misconception linked = mis(ASSIGN_LINKED,
    T("Кажется, что b = a связывает переменные навсегда", "b = a айнымалыларды мәңгі байланыстырады деп ойлайсыз", "Thinking b = a links the variables forever"),
    Ts("b = a копирует значение " + S(A) + " в момент выполнения. Когда потом a меняется, b остаётся " + S(A) + ".",
       "b = a орындалған сәтте " + S(A) + " мәнін көшіреді. Кейін a өзгерсе де, b " + S(A) + " болып қалады.",
       "b = a copies the value " + S(A) + " at that moment. When a changes later, b stays " + S(A) + "."));
  t.setMis(S(C), linked);
  t.setMis(S(A + C), mis(ASSIGN_WRONG_OP, T("Значения сложены, хотя команды только копируют", "Мәндер қосылды, ал командалар тек көшіреді", "Values were added, but the commands only copy"),
    Ts("Здесь нет «+»: b = a просто копирует " + S(A) + ".", "Мұнда «+» жоқ: b = a жай ғана " + S(A) + " мәнін көшіреді.", "There is no «+» here: b = a just copies " + S(A) + ".")));
  t.explain = Ts("b получила копию " + S(A) + "; изменение a на " + S(C) + " её не трогает.",
                 "b " + S(A) + " көшірмесін алды; a-ның " + S(C) + " болып өзгеруі оған әсер етпейді.",
                 "b got a copy of " + S(A) + "; changing a to " + S(C) + " doesn't affect it.");
  return t;
}

// x = X, y = Y, затем x = y, затем y = x. Чему равно y?
inline Task genSwap(Rng& r) {
  int X = rint(r, 2, 9), Y = rint(r, 2, 8);
  if (Y >= X) Y++;
  Task t; t.generated = true; t.skill = ASSIGN; t.type = T_SWAP;
  t.a = X; t.k = Y;
  t.q = Ts("x = " + S(X) + ", y = " + S(Y) + ". Затем x = y, затем y = x. Чему равно y?",
           "x = " + S(X) + ", y = " + S(Y) + ". Содан кейін x = y, содан кейін y = x. y неге тең?",
           "x = " + S(X) + ", y = " + S(Y) + ". Then x = y, then y = x. What is y?");
  t.answer = S(Y);
  t.nOpts = 3; t.options[0] = S(Y); t.options[1] = S(X); t.options[2] = S(X + Y);
  shuffle3(t.options, 3, r);
  t.setMis(S(X), mis(ASSIGN_ORDER,
    T("Кажется, что команды выполняются одновременно", "Командалар бір мезетте орындалады деп ойлайсыз", "Thinking the commands run at the same time"),
    Ts("Команды идут по очереди: после x = y в x уже " + S(Y) + ", поэтому y = x снова даёт " + S(Y) + ". Обмена не произошло.",
       "Командалар кезекпен орындалады: x = y-тен кейін x-те " + S(Y) + " тұр, сондықтан y = x тағы " + S(Y) + " береді. Алмасу болмады.",
       "Commands run one after another: after x = y, x already holds " + S(Y) + ", so y = x gives " + S(Y) + " again. No swap happened.")));
  t.setMis(S(X + Y), mis(ASSIGN_WRONG_OP, T("Значения сложены, хотя команды только копируют", "Мәндер қосылды, ал командалар тек көшіреді", "Values were added, but the commands only copy"),
    Ts("Здесь нет «+»: каждая команда просто копирует одно значение.", "Мұнда «+» жоқ: әр команда бір мәнді жай көшіреді.", "There is no «+» here: each command just copies one value.")));
  t.explain = Ts("x = y делает x = " + S(Y) + "; потом y = x даёт y = " + S(Y) + ".",
                 "x = y орындалғанда x = " + S(Y) + "; содан кейін y = x береді: y = " + S(Y) + ".",
                 "x = y makes x = " + S(Y) + "; then y = x gives y = " + S(Y) + ".");
  return t;
}

// s = 0, повторить n раз: s = s + k
inline Task genLoopSum(Rng& r) {
  int n = rint(r, 3, 6), k = rint(r, 2, 5);
  Task t; t.generated = true; t.skill = LOOP; t.type = T_LOOP; t.sum = true;
  t.n = n; t.k = k;
  t.q = Ts("s = 0, затем «повторить " + S(n) + " " + plural(n, "раз", "раза", "раз") + ": s = s + " + S(k) + "». Чему равно s?",
           "s = 0, содан кейін «" + S(n) + " рет қайтала: s = s + " + S(k) + "». s неге тең?",
           "s = 0, then «repeat " + S(n) + " times: s = s + " + S(k) + "». What is s?");
  t.answer = S(n * k);
  t.nOpts = 3; t.options[0] = t.answer; t.options[1] = S(k); t.options[2] = S((n - 1) * k);
  shuffle3(t.options, 3, r);
  t.setMis(S(k), mis(LOOP_ONCE, titleLoopOnce(),
    Ts("s = s + " + S(k) + " выполняется на каждом из " + S(n) + " повторов, и s каждый раз растёт.",
       "s = s + " + S(k) + " " + S(n) + " қайталаудың әрқайсысында орындалады, s әр жолы өседі.",
       "s = s + " + S(k) + " runs on each of the " + S(n) + " repeats, and s grows every time.")));
  t.setMis(S((n - 1) * k), mis(LOOP_OFF_BY_ONE, titleOffByOne(),
    Ts("Повторов ровно " + S(n) + ": s = " + S(k) + " × " + S(n) + ".", "Қайталау дәл " + S(n) + ": s = " + S(k) + " × " + S(n) + ".",
       "There are exactly " + S(n) + " repeats: s = " + S(k) + " × " + S(n) + ".")));
  t.explain = Ts(S(n) + " раз прибавили " + S(k) + ": s = " + S(n * k) + ".", S(k) + " саны " + S(n) + " рет қосылды: s = " + S(n * k) + ".",
                 S(k) + " was added " + S(n) + " times: s = " + S(n * k) + ".");
  return t;
}

// для i от a до b, не включая b
inline Task genLoopExcl(Rng& r) {
  int n = rint(r, 3, 6), from = rint(r, 1, 5), end = from + n;   // i = from .. end−1
  std::string list = listFrom(from, n);
  Task t; t.generated = true; t.skill = LOOP; t.type = T_LOOP;
  t.n = n; t.k = 1; t.from = from; t.to = end - 1;
  t.q = Ts("Сколько сигналов прозвучит по команде «для i от " + S(from) + " до " + S(end) + ", не включая " + S(end) + ": подать сигнал»?",
           "«i = " + S(from) + " ... " + S(end) + " үшін (" + S(end) + " кірмейді): сигнал бер» командасы бойынша неше сигнал естіледі?",
           "How many beeps will sound for «for i from " + S(from) + " up to " + S(end) + ", not including " + S(end) + ": beep»?");
  t.answer = S(n);
  t.nOpts = 3; t.options[0] = t.answer; t.options[1] = S(n + 1); t.options[2] = "1";
  shuffle3(t.options, 3, r);
  t.setMis(S(n + 1), mis(LOOP_OFF_BY_ONE, titleOffByOne(),
    Ts(S(end) + " не входит: i = " + list + " — это " + S(n) + ".", S(end) + " кірмейді: i = " + list + " — бұл " + S(n) + ".",
       S(end) + " is not included: i = " + list + " — that is " + S(n) + ".")));
  t.setMis("1", mis(LOOP_ONCE, titleLoopOnce(),
    Ts("Сигнал звучит для каждого i: " + list + ".", "Сигнал әр i үшін естіледі: " + list + ".", "A beep sounds for every i: " + list + ".")));
  t.explain = Ts("i = " + list + " (" + S(end) + " не входит) — " + S(n) + " " + plural(n, "повтор", "повтора", "повторов") + ".",
                 "i = " + list + " (" + S(end) + " кірмейді) — " + S(n) + " қайталау.",
                 "i = " + list + " (" + S(end) + " excluded) — " + S(n) + " " + plEn(n, "repeat", "repeats") + ".");
  return t;
}

// Выбор вида задачи: под заблуждение (focus) — только подходящие виды, иначе любой.
inline Task generate(Skill s, Rng& r, int focus) {
  if (s == ASSIGN) {
    if (focus == ASSIGN_LINKED) return genAssignCopy(r);
    if (focus == ASSIGN_ORDER) return genSwap(r);
    if (focus == ASSIGN_NO_CHANGE) return r() < 0.5 ? genAssignChain(r) : genAssignSub(r);
    if (focus == ASSIGN_WRONG_OP) return r() < 0.6 ? genAssign(r, focus) : genAssignSub(r);
    switch (rint(r, 0, 4)) {
      case 0: return genAssign(r, MC_NONE);
      case 1: return genAssignChain(r);
      case 2: return genAssignSub(r);
      case 3: return genAssignCopy(r);
      default: return genSwap(r);
    }
  }
  if (s == LOOP) {
    if (focus == LOOP_ONCE) return r() < 0.5 ? genLoop(r, focus) : genLoopSum(r);
    if (focus == LOOP_OFF_BY_ONE) { int v = rint(r, 0, 2); return v == 0 ? genLoopRange(r) : v == 1 ? genLoopExcl(r) : genLoopSum(r); }
    switch (rint(r, 0, 3)) {
      case 0: return genLoop(r, MC_NONE);
      case 1: return genLoopRange(r);
      case 2: return genLoopSum(r);
      default: return genLoopExcl(r);
    }
  }
  return genCompareKind(r, focus, r() < 0.5);
}

// Набор задач для тренировки: 3 карточки задания + новые задачи, навыки по очереди.
inline std::vector<Task> buildRound(uint32_t seed, int count) {
  std::vector<Task> out = CARDS();
  std::vector<std::string> shown;
  for (const Task& t : out) shown.push_back(t.q);
  Rng r(seed ^ 0x5A17C0DEu);
  while ((int)out.size() < count) {
    Skill s = (Skill)(out.size() % SKILL_COUNT);
    // тот же вид задачи, что у предыдущей задачи этого навыка, не повторяем — так разнообразнее
    auto kind = [](const Task& t) { return t.type * 8 + t.sum * 4 + t.less * 2 + (t.from != 0); };
    auto usedKind = [&](int k) {
      for (const Task& o : out) if (o.skill == s && kind(o) == k) return true;
      return false;
    };
    Task t;
    for (int i = 0; i < 60; i++) {
      t = generate(s, r, MC_NONE);
      if (std::find(shown.begin(), shown.end(), t.q) == shown.end() && (!usedKind(kind(t)) || i > 40)) break;
    }
    shown.push_back(t.q);
    out.push_back(t);
  }
  return out;
}

// Ответ «заново», независимо от генератора — для самопроверки.
inline std::string solve(const Task& t) {
  if (t.type == T_ASSIGN) {
    int x = t.a;
    for (int i = 0; i < t.nOps; i++)
      x = t.opsOp[i] == '+' ? x + t.opsVal[i] : t.opsOp[i] == '-' ? x - t.opsVal[i] : x * t.opsVal[i];
    return S(x);
  }
  if (t.type == T_COPY) { int a = t.a, b = a; a = t.k; (void)a; return S(b); }
  if (t.type == T_SWAP) { int x = t.a, y = t.k; x = y; y = x; return S(y); }
  if (t.type == T_LOOP) {
    int total = 0;
    for (int i = t.from ? t.from : 1; i <= (t.to ? t.to : t.n); i++) total += t.k;
    return S(total);
  }
  return cmpPass(t, t.score) ? PASS() : FAIL();
}

// ---------------------------------------------------------------- ML (js/ml.js)
struct Answer { Task task; std::string selected; };

struct Analysis {
  bool hasLast = false, correct = false;
  Misconception cause;
  double mastery[SKILL_COUNT];
  int percent[SKILL_COUNT];
  Skill weakest = ASSIGN;
  Task nextTask;
  std::string reason;
};

static const int PROOFS = 2;   // сколько новых задач подряд доказывают, что заблуждение исправлено

inline uint32_t detects(const Task& t) {
  uint32_t mask = 0;
  for (int i = 0; i < t.nOpts; i++) {
    Misconception m = causeOf(t, t.options[i]);
    if (m.valid()) mask |= 1u << m.code;
  }
  return mask;
}

inline int contrastOf(int code) {
  if (code == COMPARE_STRICT) return COMPARE_INCLUSIVE;
  if (code == COMPARE_INCLUSIVE) return COMPARE_STRICT;
  return MC_NONE;
}

inline int jsRound(double v) { return (int)floor(v + 0.5); }

inline Analysis analyze(const std::vector<Answer>& answers, uint32_t seed) {
  struct Entry { const Task* task; bool seen, correct; Misconception cause; };
  std::vector<Entry> entries;
  std::vector<std::string> shown;
  for (const Answer& a : answers) {
    bool seen = std::find(shown.begin(), shown.end(), a.task.q) != shown.end();
    if (!seen) shown.push_back(a.task.q);
    entries.push_back({ &a.task, seen, a.selected == a.task.answer, causeOf(a.task, a.selected) });
  }

  Analysis r;
  // BKT
  BktParams base;
  for (int s = 0; s < SKILL_COUNT; s++) r.mastery[s] = base.L0;
  for (const Entry& e : entries) {
    BktParams p = base; p.G = 1.0 / e.task->nOpts;
    int s = e.task->skill;
    r.mastery[s] = bktUpdate(r.mastery[s], e.correct, e.seen ? afterReveal(p) : p);
  }
  int w = 0;
  for (int s = 1; s < SKILL_COUNT; s++) if (r.mastery[s] < r.mastery[w]) w = s;
  r.weakest = (Skill)w;
  for (int s = 0; s < SKILL_COUNT; s++) r.percent[s] = jsRound(r.mastery[s] * 100);

  if (!entries.empty()) {
    r.hasLast = true;
    r.correct = entries.back().correct;
    r.cause = entries.back().cause;
  }

  // Неисправленные заблуждения. Ответ на уже показанную задачу ничего не доказывает.
  struct Active { bool on = false; Misconception m; Skill skill = ASSIGN; int left = 0, last = 0; };
  Active act[MC_COUNT];
  for (int i = 0; i < (int)entries.size(); i++) {
    const Entry& e = entries[i];
    if (e.cause.valid()) {
      Active& a = act[e.cause.code];
      a.on = true; a.m = e.cause; a.skill = e.task->skill; a.left = PROOFS; a.last = i;
    } else if (e.correct && !e.seen) {
      uint32_t d = detects(*e.task);
      for (int c = 0; c < MC_COUNT; c++)
        if ((d & (1u << c)) && act[c].on && --act[c].left == 0) act[c].on = false;
    }
  }
  const Active* target = nullptr;
  for (int c = 0; c < MC_COUNT; c++) {
    if (!act[c].on) continue;
    if (!target) { target = &act[c]; continue; }
    double dm = r.mastery[act[c].skill] - r.mastery[target->skill];
    if (dm < 0 || (dm == 0 && act[c].last > target->last)) target = &act[c];
  }

  Skill skill = target ? target->skill : r.weakest;
  int focus = target ? target->m.code : MC_NONE;
  // Если давать только ≥ на границе, ответ всегда «Зачёт» — чередуем с парной задачей.
  if (contrastOf(focus) != MC_NONE && !entries.empty()) {
    const Entry& last = entries.back();
    if (last.task->generated && last.correct && (detects(*last.task) & (1u << focus))) focus = contrastOf(focus);
  }

  Rng rand(seed + (uint32_t)entries.size() * 7919u);
  Task task;
  for (int i = 0; i < 50; i++) {
    task = generate(skill, rand, focus);
    if (std::find(shown.begin(), shown.end(), task.q) == shown.end()) break;
  }
  r.nextTask = task;
  r.reason = target ? T("Тренируем слабое место: ", "Әлсіз жерді жаттықтырамыз: ", "Training a weak spot: ") + target->m.title
                    : std::string(T("Самая слабая тема: ", "Ең әлсіз тақырып: ", "Weakest topic: ")) + skillName(skill);
  return r;
}

// ---------------------------------------------------------------- «Покажи по шагам» (js/trace.js)
struct TraceStep {
  std::string line, note;
  std::string vars;           // что лежит в переменных после шага (для экрана)
  int x = 0;                  // assign: значение x
  int rep = 0, total = 0;     // loop: номер повтора и сигналов всего
  int value = 0; bool pass = false, highlight = false;   // compare
};

inline std::vector<TraceStep> trace(const Task& t) {
  std::vector<TraceStep> st;
  auto step = [&](const std::string& line, const std::string& vars, const std::string& note) {
    TraceStep s; s.line = line; s.vars = vars; s.note = note; st.push_back(s);
  };
  if (t.type == T_ASSIGN) {
    int x = t.a;
    step("x = " + S(x), "x = " + S(x), Ts("В x записали " + S(x) + ".", "x-ке " + S(x) + " жазылды.", "x is set to " + S(x) + "."));
    for (int i = 0; i < t.nOps; i++) {
      std::string op = t.opsOp[i] == '+' ? "+" : t.opsOp[i] == '-' ? "−" : "×";
      int v = t.opsVal[i], old = x;
      std::string line = "x = x " + op + " " + S(v);
      x = t.opsOp[i] == '+' ? x + v : t.opsOp[i] == '-' ? x - v : x * v;
      std::string calc = "x " + op + " " + S(v) + " = " + S(old) + " " + op + " " + S(v) + " = " + S(x) + ".";
      step(line, "x = " + S(old), Ts("Справа считаем " + calc, "Оң жақта есептейміз: " + calc, "On the right we compute " + calc));
      step(line, "x = " + S(x), Ts("Результат " + S(x) + " записали обратно в x. Старое значение " + S(old) + " стёрто.",
                                   S(x) + " нәтижесі x-ке қайта жазылды. Ескі " + S(old) + " мәні өшірілді.",
                                   "The result " + S(x) + " is written back into x. The old value " + S(old) + " is erased."));
    }
  } else if (t.type == T_COPY) {
    std::string A = S(t.a), C = S(t.k);
    step("a = " + A, "a=" + A, Ts("В a записали " + A + ".", "a-ға " + A + " жазылды.", "a is set to " + A + "."));
    step("b = a", "a=" + A + " b=" + A, Ts("b получила копию значения a: " + A + ".", "b-ға a мәнінің көшірмесі берілді: " + A + ".", "b gets a copy of a's value: " + A + "."));
    step("a = " + C, "a=" + C + " b=" + A, Ts("a стала " + C + ", а b по-прежнему " + A + ".", "a " + C + " болды, ал b әлі " + A + ".", "a becomes " + C + ", but b is still " + A + "."));
  } else if (t.type == T_SWAP) {
    std::string X = S(t.a), Y = S(t.k);
    step("x = " + X + ", y = " + Y, "x=" + X + " y=" + Y, "x = " + X + ", y = " + Y + ".");
    step("x = y", "x=" + Y + " y=" + Y, Ts("x = y: в x записали " + Y + ". Старое " + X + " стёрто!", "x = y: x-ке " + Y + " жазылды. Ескі " + X + " өшірілді!",
                                          "x = y: x now holds " + Y + ". The old " + X + " is erased!"));
    step("y = x", "x=" + Y + " y=" + Y, Ts("y = x: в x уже " + Y + ", поэтому y = " + Y + ".", "y = x: x-те қазір " + Y + ", сондықтан y = " + Y + ".",
                                          "y = x: x already holds " + Y + ", so y = " + Y + "."));
  } else if (t.type == T_LOOP) {
    int total = 0;
    for (int i = 1; i <= t.n; i++) {
      int prev = total;
      total += t.k;
      TraceStep s; s.rep = i; s.total = total;
      if (t.from) s.line = "i = " + S(t.from + i - 1);
      else s.line = Ts("повтор " + S(i) + " из " + S(t.n), "қайталау " + S(i) + " / " + S(t.n), "repeat " + S(i) + " of " + S(t.n));
      if (t.sum) {
        s.vars = "s = " + S(total);
        std::string calc = "s = " + S(prev) + " + " + S(t.k) + " = " + S(total) + ".";
        s.note = Ts("Повтор " + S(i) + ": " + calc, S(i) + "-қайталау: " + calc, "Repeat " + S(i) + ": " + calc);
      } else {
        s.note = Ts("Повтор " + S(i) + ": " + (t.k == 1 ? std::string("один сигнал") : S(t.k) + " сигнала") + ". Всего " + S(total) + ".",
                    S(i) + "-қайталау: " + (t.k == 1 ? std::string("бір сигнал") : S(t.k) + " сигнал") + ". Барлығы " + S(total) + ".",
                    "Repeat " + S(i) + ": " + (t.k == 1 ? std::string("one beep") : S(t.k) + " beeps") + ". Total " + S(total) + ".");
      }
      st.push_back(s);
    }
  } else {
    std::string sign = cmpSign(t);
    for (int sc = t.t - 1; sc <= t.t + 1; sc++) {
      bool pass = cmpPass(t, sc);
      TraceStep s; s.line = S(sc) + " " + sign + " " + S(t.t); s.value = sc; s.pass = pass; s.highlight = sc == t.score;
      s.note = s.line + " — " + (pass ? Ts("верно → Зачёт", "дұрыс → Өтті", "true → Pass") : Ts("неверно → Незачёт", "дұрыс емес → Өтпеді", "false → Fail")) + ".";
      st.push_back(s);
    }
  }
  return st;
}

}  // namespace aq
