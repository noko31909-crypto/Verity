// Весь код приложения. Он вынесен из .ino в .h, потому что Arduino IDE
// автоматически вставляет прототипы функций в начало .ino раньше объявлений типов.
#pragma once
#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <U8g2lib.h>

#include "config.h"
#include "aq_core.h"
#include "nox_sprites.h"

using aq::Task;
using aq::T;
using std::string;
using std::vector;

// ------------------------------------------------------------------ цвета (палитра веб-версии)
#define RGB565(r, g, b) (uint16_t)((((r) & 0xF8) << 8) | (((g) & 0xFC) << 3) | ((b) >> 3))
static const uint16_t C_BG     = RGB565(0x20, 0x12, 0x48);
static const uint16_t C_PANEL  = RGB565(0x34, 0x20, 0x6A);
static const uint16_t C_EDGE   = RGB565(0x4E, 0x3A, 0x8A);
static const uint16_t C_VIOLET = RGB565(0x6E, 0x4A, 0xE2);
static const uint16_t C_ORANGE = RGB565(0xFF, 0x8A, 0x1F);
static const uint16_t C_AMBER  = RGB565(0xFF, 0xC4, 0x66);
static const uint16_t C_CREAM  = RGB565(0xFF, 0xEF, 0xD6);
static const uint16_t C_MUTED  = RGB565(0xCB, 0xBD, 0xF5);
static const uint16_t C_DIM    = RGB565(0x8A, 0x7C, 0xB8);
static const uint16_t C_OK     = RGB565(0x5F, 0xE3, 0xA1);
static const uint16_t C_OK_BG  = RGB565(0x1D, 0x50, 0x4A);
static const uint16_t C_BAD    = RGB565(0xFF, 0x80, 0x80);
static const uint16_t C_BAD_BG = RGB565(0x64, 0x26, 0x46);
static const uint16_t C_SEL_BG = RGB565(0x4A, 0x2E, 0x8A);
static const uint16_t C_WHITE  = 0xFFFF;
static const uint16_t C_BLACK  = 0x0000;

// ------------------------------------------------------------------ шрифты (кириллица + казахские буквы)
#define F_BODY  u8g2_font_6x12_t_cyrillic    // основной текст TFT (есть ә ғ қ ң ө ұ ү һ і)
#define F_SMALL u8g2_font_5x8_t_cyrillic     // подписи
#define F_BIG   u8g2_font_10x20_t_cyrillic   // счёт, заголовки
#define F_OLED  u8g2_font_5x7_t_cyrillic     // OLED
// Жирного шрифта с казахскими буквами в U8g2 нет — для казахского заголовки обычным шрифтом.
inline const uint8_t* fBold() { return aq::lang() == aq::KK ? F_BODY : u8g2_font_6x13B_t_cyrillic; }

// ------------------------------------------------------------------ железо
static const int SCR_W = 128, SCR_H = 160;
Adafruit_ST7735 tft(TFT_CS, TFT_DC, TFT_RST);
GFXcanvas16 canvas(SCR_W, SCR_H);   // кадр рисуется в памяти и отправляется целиком — без мерцания

#if OLED_SH1106
U8G2_SH1106_128X64_NONAME_F_HW_I2C oledNox(OLED_ROTATION, U8X8_PIN_NONE, I2C_SCL, I2C_SDA);
U8G2_SH1106_128X64_NONAME_F_HW_I2C oledStats(OLED_ROTATION, U8X8_PIN_NONE, I2C_SCL, I2C_SDA);
#else
U8G2_SSD1306_128X64_NONAME_F_HW_I2C oledNox(OLED_ROTATION, U8X8_PIN_NONE, I2C_SCL, I2C_SDA);
U8G2_SSD1306_128X64_NONAME_F_HW_I2C oledStats(OLED_ROTATION, U8X8_PIN_NONE, I2C_SCL, I2C_SDA);
#endif
bool hasNox = true, hasStats = true;

// ------------------------------------------------------------------ типы
enum Mood { M_THINKING, M_HAPPY, M_CONFUSED, M_SAD, M_EXCITED, M_PLAYFUL, M_CELEBRATING };
enum Screen { SC_LANG, SC_HELP, SC_PLAY, SC_MENU };
enum Key { KEY_UP, KEY_DOWN, KEY_LEFT, KEY_RIGHT, KEY_OK, KEY_BACK };
// Режим трёх кнопок (нет ▼ и джойстика): ▲ — следующий вариант / листать по кругу,
// ► — OK / далее, ◄ — назад / меню, а после ответа — «Покажи по шагам».
#define THREE_BUTTONS (BTN_DOWN_PIN < 0 && JOY_SW_PIN < 0)
enum HintIcon { IC_UD, IC_OK, IC_LEFT, IC_RIGHT };
struct Hint { HintIcon icon; string label; };
struct TextLine { string s; uint16_t color; const uint8_t* f; string right; };
enum MenuItem { MI_CONTINUE, MI_EXIT_PRACTICE, MI_RESTART, MI_LANG, MI_HELP };

static const int PRACTICE_SIZE = 3;

struct Practice {
  bool active = false;
  Task task;
  string reason;
  int idx = 0, selected = -1, correct = 0;
  int phase = 0;              // 0 — вопрос, 1 — разбор, 2 — итог
  bool lastCorrect = false;
  vector<bool> results;
};

struct App {
  Screen screen = SC_LANG;
  int langCursor = 0;
  bool started = false;        // игра уже начата (язык выбран хотя бы раз)
  int menuCursor = 0;
  aq::Game game;
  Practice p;
  vector<aq::Answer> practiceAnswers;
  bool traceOpen = false;
  int traceStep = 0;
  int scroll = 0, maxScroll = 0;
  uint32_t seed = 1;
  aq::Analysis an;
  string speechOverride;      // временная реплика Нокса («Дзынь!»)
  uint32_t speechUntil = 0;
} app;

bool tftDirty = true, statsDirty = true;
int pendingBeeps = 0;
uint32_t nextBeepAt = 0;

// ------------------------------------------------------------------ данные для панелей (как в ui.js)
vector<aq::Answer> allAnswers() {
  vector<aq::Answer> v;
  for (const aq::LogEntry& e : app.game.log) v.push_back({ app.game.tasks[e.taskIdx], e.selected });
  for (const aq::Answer& a : app.practiceAnswers) v.push_back(a);
  return v;
}

vector<bool> correctness() {
  vector<bool> v;
  for (const aq::LogEntry& e : app.game.log) v.push_back(e.correct);
  for (const aq::Answer& a : app.practiceAnswers) v.push_back(a.selected == a.task.answer);
  return v;
}

void streaks(int& cur, int& best) {
  cur = best = 0;
  for (bool ok : correctness()) { cur = ok ? cur + 1 : 0; if (cur > best) best = cur; }
}

int solvedCards() {   // сколько разных задач тренировки решено хотя бы раз
  vector<bool> solved(app.game.tasks.size(), false);
  for (const aq::LogEntry& e : app.game.log) if (e.correct) solved[e.taskIdx] = true;
  int n = 0;
  for (bool b : solved) n += b;
  return n;
}

int totalCorrect() {
  int n = 0;
  for (bool ok : correctness()) n += ok;
  return n;
}

void refreshAnalysis() { app.an = aq::analyze(allAnswers(), app.seed); }

// ------------------------------------------------------------------ текст
// Символы, которых нет в шрифтах U8g2, заменяются; буквы, которых нет в мелком шрифте
// (например «ң» в 5x7), — ближайшими русскими.
static uint32_t utf8Next(const string& s, size_t& i) {
  uint8_t c = s[i++];
  if (c < 0x80) return c;
  int extra = (c >= 0xF0) ? 3 : (c >= 0xE0) ? 2 : 1;
  uint32_t cp = c & (0x3F >> extra);
  while (extra-- > 0 && i < s.size()) cp = (cp << 6) | (s[i++] & 0x3F);
  return cp;
}
static void utf8Put(string& out, uint32_t cp) {
  if (cp < 0x80) out += (char)cp;
  else if (cp < 0x800) { out += (char)(0xC0 | (cp >> 6)); out += (char)(0x80 | (cp & 0x3F)); }
  else { out += (char)(0xE0 | (cp >> 12)); out += (char)(0x80 | ((cp >> 6) & 0x3F)); out += (char)(0x80 | (cp & 0x3F)); }
}

string fixGlyphs(const string& s, u8g2_t* u) {
  static const char* const MAP[][2] = {
    { "≥", ">=" }, { "≤", "<=" }, { "«", "\"" }, { "»", "\"" }, { "−", "-" }, { "×", "*" },
    { "—", "-" }, { "→", "->" }, { "№", "N" }, { "…", "..." }, { "·", "-" }, { "\xC2\xA0", " " }
  };
  string t = s;
  for (auto& m : MAP) {
    size_t pos = 0, ln = strlen(m[0]);
    while ((pos = t.find(m[0], pos)) != string::npos) { t.replace(pos, ln, m[1]); pos += strlen(m[1]); }
  }
  if (!u) return t;
  static const uint32_t FALL[][2] = {
    { 0x4D9, 0x430 }, { 0x4D8, 0x410 }, { 0x493, 0x433 }, { 0x492, 0x413 }, { 0x49B, 0x43A }, { 0x49A, 0x41A },
    { 0x4A3, 0x43D }, { 0x4A2, 0x41D }, { 0x4E9, 0x43E }, { 0x4E8, 0x41E }, { 0x4B1, 0x443 }, { 0x4B0, 0x423 },
    { 0x4AF, 0x443 }, { 0x4AE, 0x423 }, { 0x4BB, 0x445 }, { 0x4BA, 0x425 }, { 0x456, 'i' }, { 0x406, 'I' } };
  string out;
  size_t i = 0;
  while (i < t.size()) {
    uint32_t cp = utf8Next(t, i);
    if (cp >= 0x80 && !u8g2_IsGlyph(u, cp)) {
      uint32_t rep = '?';
      for (auto& f : FALL) if (f[0] == cp) rep = f[1];
      cp = rep;
    }
    utf8Put(out, cp);
  }
  return out;
}

// Перенос по словам. measure — ширина уже исправленной строки в пикселях.
template <typename Measure>
vector<string> wrapText(const string& text, int maxW, Measure measure) {
  vector<string> lines;
  string line;
  size_t i = 0;
  while (i <= text.size()) {
    size_t sp = text.find(' ', i);
    if (sp == string::npos) sp = text.size();
    string word = text.substr(i, sp - i);
    string cand = line.empty() ? word : line + " " + word;
    if (measure(cand.c_str()) <= maxW) {
      line = cand;
    } else {
      if (!line.empty()) lines.push_back(line);
      line = word;
      while (measure(line.c_str()) > maxW && line.size() > 1) {   // слово длиннее строки
        size_t cut = line.size();
        string part;
        do {
          do { cut--; } while (cut > 0 && (line[cut] & 0xC0) == 0x80);
          part = line.substr(0, cut);
        } while (cut > 1 && measure(part.c_str()) > maxW);
        lines.push_back(part);
        line = line.substr(cut);
      }
    }
    i = sp + 1;
  }
  if (!line.empty()) lines.push_back(line);
  return lines;
}

// ------------------------------------------------------------------ рисование на TFT
// Текст на TFT рисует движок шрифтов U8g2: вместо своего буфера он вызывает tftHvLine,
// а та рисует линии прямо в canvas.
static u8g2_t fe;
static u8x8_display_info_t feInfo;
static uint8_t feBuf[SCR_W * SCR_H / 8];
static uint16_t feColor = C_WHITE;

static void tftHvLine(u8g2_t*, u8g2_uint_t x, u8g2_uint_t y, u8g2_uint_t len, uint8_t dir) {
  if (dir == 0) canvas.drawFastHLine(x, y, len, feColor);
  else canvas.drawFastVLine(x, y, len, feColor);
}
static uint8_t feDisplayCb(u8x8_t* u8x8, uint8_t msg, uint8_t, void*) {
  if (msg == U8X8_MSG_DISPLAY_SETUP_MEMORY) u8x8_d_helper_display_setup_memory(u8x8, &feInfo);
  return 1;
}
static uint8_t feDummyCb(u8x8_t*, uint8_t, uint8_t, void*) { return 1; }

void fontEngineBegin() {
  memset(&feInfo, 0, sizeof(feInfo));
  feInfo.tile_width = SCR_W / 8;  feInfo.tile_height = SCR_H / 8;
  feInfo.pixel_width = SCR_W;     feInfo.pixel_height = SCR_H;
  u8x8_Setup(u8g2_GetU8x8(&fe), feDisplayCb, feDummyCb, feDummyCb, feDummyCb);
  u8g2_SetupBuffer(&fe, feBuf, SCR_H / 8, tftHvLine, U8G2_R0);
  u8g2_SetFontMode(&fe, 1);
  u8g2_SetDrawColor(&fe, 1);
  u8g2_SetFontDirection(&fe, 0);
}

void font(const uint8_t* f) { u8g2_SetFont(&fe, f); }
int textW(const string& s) { return u8g2_GetUTF8Width(&fe, fixGlyphs(s, &fe).c_str()); }
int lineH() { return u8g2_GetAscent(&fe) - u8g2_GetDescent(&fe) + 2; }

void text(int x, int y, const string& s, uint16_t color) {   // y — верх строки
  feColor = color;
  u8g2_DrawUTF8(&fe, x, y + u8g2_GetAscent(&fe), fixGlyphs(s, &fe).c_str());
}
void textC(int cx, int y, const string& s, uint16_t color) { text(cx - textW(s) / 2, y, s, color); }
void textR(int rx, int y, const string& s, uint16_t color) { text(rx - textW(s), y, s, color); }

vector<string> wrapTft(const string& s, int maxW) {
  return wrapText(fixGlyphs(s, &fe), maxW, [](const char* t) { return (int)u8g2_GetUTF8Width(&fe, t); });
}

void iconCheck(int x, int y, uint16_t c) {   // 9x7
  for (int d = 0; d < 2; d++) {
    canvas.drawLine(x, y + 3 + d, x + 3, y + 6 + d, c);
    canvas.drawLine(x + 3, y + 6 + d, x + 8, y + d, c);
  }
}
void iconCross(int x, int y, uint16_t c) {   // 7x7
  for (int d = 0; d < 2; d++) {
    canvas.drawLine(x + d, y, x + 6 + d, y + 6, c);
    canvas.drawLine(x + 6 + d, y, x + d, y + 6, c);
  }
}
void iconBell(int x, int y, uint16_t c) {    // 9x10
  canvas.fillCircle(x + 4, y + 4, 3, c);
  canvas.fillRect(x + 1, y + 4, 7, 3, c);
  canvas.fillRect(x, y + 7, 9, 1, c);
  canvas.fillCircle(x + 4, y + 9, 1, c);
  canvas.drawPixel(x + 4, y, c);
}
void iconSpark(int x, int y, uint16_t c) {   // 7x7
  canvas.drawFastVLine(x + 3, y, 7, c);
  canvas.drawFastHLine(x, y + 3, 7, c);
  canvas.fillRect(x + 2, y + 2, 3, 3, c);
}
// Значки управления (9x9): ▲▼, нажатие джойстика, ◄, ►. cy — центр по вертикали.
void controlIcon(HintIcon ic, int x, int cy) {
  switch (ic) {
    case IC_UD:
      if (THREE_BUTTONS) { canvas.fillTriangle(x, cy + 3, x + 6, cy + 3, x + 3, cy - 3, C_AMBER); break; }   // ▲
      canvas.fillTriangle(x, cy - 1, x + 6, cy - 1, x + 3, cy - 5, C_AMBER);
      canvas.fillTriangle(x, cy + 1, x + 6, cy + 1, x + 3, cy + 5, C_AMBER);
      break;
    case IC_OK:
      if (THREE_BUTTONS) { canvas.fillTriangle(x + 1, cy - 4, x + 1, cy + 4, x + 7, cy, C_ORANGE); break; }   // ►
      canvas.drawCircle(x + 4, cy, 4, C_ORANGE);
      canvas.fillCircle(x + 4, cy, 2, C_ORANGE);
      break;
    case IC_LEFT:  canvas.fillTriangle(x + 6, cy - 4, x + 6, cy + 4, x + 1, cy, C_AMBER); break;
    case IC_RIGHT: canvas.fillTriangle(x + 1, cy - 4, x + 1, cy + 4, x + 6, cy, C_AMBER); break;
  }
}
int controlIconW(HintIcon ic) { return ic == IC_OK ? 9 : 7; }

// Подсказки управления внизу экрана: значок + слово.
void hintBar(const vector<Hint>& hints) {
  const int y = SCR_H - 13, cy = y + 6;
  canvas.fillRect(0, y - 1, SCR_W, 14, C_BLACK);
  canvas.drawFastHLine(0, y - 1, SCR_W, C_EDGE);
  font(F_SMALL);
  int total = 0;
  for (const Hint& h : hints) total += controlIconW(h.icon) + (h.label.empty() ? 0 : 2 + textW(h.label)) + 7;
  total -= 7;
  int x = std::max(1, (SCR_W - total) / 2);
  for (const Hint& h : hints) {
    controlIcon(h.icon, x, cy);
    x += controlIconW(h.icon);
    if (!h.label.empty()) { x += 2; text(x, y + 2, h.label, C_CREAM); x += textW(h.label); }
    x += 7;
  }
}

// Шапка: «пилюля» с названием и счётчик справа.
void header(const string& label, const string& counter, bool practice) {
  font(F_SMALL);
  int w = std::min(SCR_W - 30, textW(label) + (practice ? 18 : 10));
  canvas.fillRoundRect(1, 1, w, 12, 6, practice ? C_ORANGE : C_VIOLET);
  int x = 6;
  if (practice) { iconSpark(5, 3, C_BG); x = 14; }
  text(x, 3, label, practice ? C_BG : C_WHITE);
  if (!counter.empty() && w + 4 + textW(counter) <= SCR_W - 2) textR(SCR_W - 2, 3, counter, C_MUTED);   // не налезать на пилюлю
}

// Тропинка из узлов: ✓ / ✗ / текущий. При многих задачах узлы мельче, без цифр.
void pathBar(int total, const vector<bool>& results, int idx, bool locked) {
  const int y = 21, step = total > 1 ? std::min(30, 112 / (total - 1)) : 0;
  const int r = step >= 14 ? 6 : std::max(2, step / 2 - 1);
  const bool big = r == 6;
  int x0 = SCR_W / 2 - step * (total - 1) / 2;
  for (int i = 1; i < total; i++)
    canvas.drawFastHLine(x0 + (i - 1) * step + r, y, step - 2 * r, i <= (int)results.size() ? C_AMBER : C_EDGE);
  font(F_SMALL);
  for (int i = 0; i < total; i++) {
    int cx = x0 + i * step;
    if (i < (int)results.size()) {
      canvas.fillCircle(cx, y, r, results[i] ? C_OK : C_BAD);
      if (big) { if (results[i]) iconCheck(cx - 4, y - 3, C_BG); else iconCross(cx - 4, y - 3, C_BG); }
    } else if (i == idx && !locked) {
      canvas.fillCircle(cx, y, big ? r : r + 1, C_ORANGE);
      if (big) textC(cx + 1, y - 3, aq::S(i + 1), C_BG);
    } else {
      canvas.drawCircle(cx, y, r, C_EDGE);
      if (big) textC(cx + 1, y - 3, aq::S(i + 1), C_DIM);
    }
  }
}

// Список строк-кнопок (меню, выбор языка): выделенная — оранжевая рамка и ►.
void menuList(const vector<string>& items, int cursor, int y, int h) {
  font(F_BODY);
  for (int i = 0; i < (int)items.size(); i++) {
    bool on = i == cursor;
    canvas.fillRoundRect(4, y, SCR_W - 8, h, 4, on ? C_SEL_BG : C_PANEL);
    canvas.drawRoundRect(4, y, SCR_W - 8, h, 4, on ? C_ORANGE : C_EDGE);
    if (on) canvas.fillTriangle(9, y + h / 2 - 3, 9, y + h / 2 + 3, 13, y + h / 2, C_ORANGE);
    text(18, y + h / 2 - 5, items[i], on ? C_WHITE : C_MUTED);
    y += h + 3;
  }
}

// Варианты ответа. compact — тонкие строки на экране разбора.
int optionList(const Task& t, int selected, bool locked, int y, bool compact) {
  const int h = compact ? 12 : 16, gap = compact ? 1 : 3;
  for (int i = 0; i < t.nOpts; i++) {
    bool isAns = t.options[i] == t.answer, isSel = i == selected;
    uint16_t fill = C_PANEL, edge = C_EDGE, badge = C_EDGE, fg = C_WHITE;
    if (locked && isAns)       { fill = C_OK_BG;  edge = C_OK;  badge = C_OK; }
    else if (locked && isSel)  { fill = C_BAD_BG; edge = C_BAD; badge = C_BAD; }
    else if (!locked && isSel) { fill = C_SEL_BG; edge = C_ORANGE; badge = C_ORANGE; }
    else if (locked)           { fg = C_DIM; }
    canvas.fillRoundRect(2, y, SCR_W - 4, h, 4, fill);
    canvas.drawRoundRect(2, y, SCR_W - 4, h, 4, edge);
    if (!locked && isSel) canvas.drawRoundRect(3, y + 1, SCR_W - 6, h - 2, 3, edge);
    int cy = y + h / 2;
    canvas.fillCircle(11, cy, compact ? 4 : 5, badge);
    font(F_SMALL);
    textC(12, cy - 3, aq::S(i + 1), C_BG);
    font(F_BODY);
    text(20, cy - 5, t.options[i], fg);
    if (locked && isAns) iconCheck(SCR_W - 15, cy - 3, C_OK);
    else if (locked && isSel) iconCross(SCR_W - 13, cy - 3, C_BAD);
    y += h + gap;
  }
  return y;
}

void addWrapped(vector<TextLine>& out, const string& s, uint16_t color, const uint8_t* f, int maxW = SCR_W - 10) {
  font(f);
  for (const string& l : wrapTft(s, maxW)) out.push_back({ l, color, f, "" });
}

// Строки в области [y0, y1) с прокруткой app.scroll; справа — полоса прокрутки.
void scrollArea(const vector<TextLine>& lines, int y0, int y1) {
  vector<int> hs;
  int total = 0;
  for (const TextLine& l : lines) { font(l.f); hs.push_back(lineH()); total += hs.back(); }
  int maxS = 0, rest = total;
  while (maxS < (int)lines.size() && rest > y1 - y0) rest -= hs[maxS++];
  app.maxScroll = maxS;
  if (app.scroll > maxS) app.scroll = maxS;
  int y = y0;
  for (int i = app.scroll; i < (int)lines.size(); i++) {
    if (y + hs[i] > y1 + 1) break;
    font(lines[i].f);
    text(4, y, lines[i].s, lines[i].color);
    if (!lines[i].right.empty()) textR(SCR_W - 6, y, lines[i].right, lines[i].color);
    y += hs[i];
  }
  if (maxS > 0) {
    int track = y1 - y0, bar = std::max(8, track * (y1 - y0) / total);
    int by = y0 + (track - bar) * app.scroll / maxS;
    canvas.drawFastVLine(SCR_W - 2, y0, track, C_EDGE);
    canvas.fillRect(SCR_W - 3, by, 3, bar, C_AMBER);
  }
}

void sprite(int x, int y, Mood m) { canvas.drawRGBBitmap(x, y, NOX_SPRITES[m], NOX_SPRITE, NOX_SPRITE); }

// ------------------------------------------------------------------ подписи (ru / kk / en)
string hMenu()  { return T("меню", "мәзір", "menu"); }
string hBack()  { return T("назад", "артқа", "back"); }
string hNext()  { return T("далее", "әрі қарай", "next"); }
string hSteps() { return T("шаги", "қадам", "steps"); }

// ------------------------------------------------------------------ «Покажи по шагам»
void traceView(const Task& t, int y0) {
  vector<aq::TraceStep> steps = aq::trace(t);
  int i = std::min(app.traceStep, (int)steps.size() - 1);
  const aq::TraceStep& s = steps[i];
  int y = y0;
  font(F_SMALL);
  text(4, y, T("Покажи по шагам", "Қадамдап көрсет", "Step by step"), C_AMBER);
  textR(SCR_W - 4, y, aq::S(i + 1) + "/" + aq::S((int)steps.size()), C_DIM);
  y += 11;

  if (t.type == aq::T_ASSIGN || t.type == aq::T_COPY || t.type == aq::T_SWAP) {
    font(F_BODY);
    int lh = lineH(), n = i + 1, first = std::max(0, n - 4);
    canvas.fillRoundRect(2, y, SCR_W - 4, (n - first) * lh + 4, 3, C_BLACK);
    for (int j = first; j < n; j++)
      text(6, y + 2 + (j - first) * lh, (j == i ? "> " : "  ") + steps[j].line, j == i ? C_AMBER : C_DIM);
    y += (n - first) * lh + 8;
    font(F_BIG);
    if (textW(s.vars) > SCR_W - 8) font(F_BODY);
    textC(SCR_W / 2, y, s.vars, C_CREAM);
    y += 22;
  } else if (t.type == aq::T_LOOP) {
    font(fBold());
    text(4, y, s.line, C_CREAM);
    y += 14;
    if (t.sum) {
      font(F_BIG);
      textC(SCR_W / 2, y, s.vars, C_CREAM);
      y += 24;
    } else {
      for (int b = 0; b < s.total; b++) iconBell(6 + (b % 10) * 12, y + (b / 10) * 12, C_AMBER);
      y += ((s.total + 9) / 10) * 12 + 4;
    }
  } else {
    for (int j = 0; j <= i; j++) {
      const aq::TraceStep& st = steps[j];
      int x = 3 + j * 41;
      canvas.fillRoundRect(x, y, 39, 30, 4, st.pass ? C_OK_BG : C_BAD_BG);
      if (st.highlight) { canvas.drawRoundRect(x, y, 39, 30, 4, C_AMBER); canvas.drawRoundRect(x + 1, y + 1, 37, 28, 3, C_AMBER); }
      font(F_SMALL);
      string compact = fixGlyphs(st.line, nullptr);   // "69>=70" — без пробелов, чтобы влезло
      compact.erase(std::remove(compact.begin(), compact.end(), ' '), compact.end());
      textC(x + 20, y + 4, compact, C_WHITE);
      if (st.pass) iconCheck(x + 15, y + 13, C_OK); else iconCross(x + 16, y + 13, C_BAD);
      textC(x + 20, y + 21, st.pass ? aq::PASS() : aq::FAIL(), st.pass ? C_OK : C_BAD);
    }
    y += 34;
  }
  font(F_BODY);
  int lh = lineH();
  for (const string& l : wrapTft(s.note, SCR_W - 8)) {
    if (y + lh > SCR_H - 15) break;
    text(4, y, l, C_MUTED);
    y += lh;
  }
  bool last = i >= (int)steps.size() - 1;
  hintBar({ { IC_OK, last ? T("скрыть", "жабу", "close") : T("шаг", "қадам", "step") }, { IC_LEFT, hBack() } });
}

// ------------------------------------------------------------------ экраны игры
void questionLayout(const Task& t, int selected, bool locked, bool lastCorrect, const aq::Misconception& m, bool lastQ) {
  if (!locked) {
    font(F_BODY);
    vector<string> q = wrapTft(t.q, SCR_W - 8);
    int lh = lineH(), y = 32;
    int optH = t.nOpts * 19;
    if ((int)q.size() * lh + optH > SCR_H - 16 - y) { font(F_SMALL); q = wrapTft(t.q, SCR_W - 8); lh = lineH(); }
    for (const string& l : q) { text(4, y, l, C_WHITE); y += lh; }
    optionList(t, selected, false, std::max(y + 4, SCR_H - 16 - optH), false);
    if (selected < 0) hintBar({ { IC_UD, T("выбери ответ", "жауап таңда", "pick answer") }, { IC_LEFT, hMenu() } });
    else hintBar({ { IC_UD, T("выбор", "таңдау", "pick") }, { IC_OK, T("ответить", "жауап беру", "answer") }, { IC_LEFT, "" } });
    return;
  }
  if (app.traceOpen) { traceView(t, 31); return; }   // разбор по шагам — на весь экран
  int y = optionList(t, selected, true, 30, true) + 3;
  vector<TextLine> lines;
  if (lastCorrect) addWrapped(lines, T("Верно!", "Дұрыс!", "Correct!"), C_OK, fBold());
  else addWrapped(lines, T("Неверно. Правильный ответ: ", "Қате. Дұрыс жауап: ", "Wrong. Correct answer: ") + t.answer, C_BAD, fBold());
  addWrapped(lines, t.explain, C_CREAM, F_BODY);
  if (!lastCorrect && m.valid()) {
    lines.push_back({ "", C_BG, F_SMALL, "" });
    addWrapped(lines, T("Похоже, причина: ", "Себебі, шамасы: ", "Likely cause: ") + m.title, C_AMBER, F_BODY);
    addWrapped(lines, m.hint, C_MUTED, F_BODY);
  }
  scrollArea(lines, y, SCR_H - 15);
  string next = lastQ ? T("итог", "қорытынды", "result") : hNext();
  if (THREE_BUTTONS) {
    if (app.maxScroll > 0) hintBar({ { IC_OK, next }, { IC_LEFT, hSteps() }, { IC_UD, "" } });
    else hintBar({ { IC_OK, next }, { IC_LEFT, hSteps() } });
  } else if (app.maxScroll > 0) hintBar({ { IC_OK, next }, { IC_RIGHT, hSteps() }, { IC_UD, "" } });
  else hintBar({ { IC_OK, next }, { IC_RIGHT, hSteps() }, { IC_LEFT, hMenu() } });
}

void drawQuestion() {
  aq::Game& g = app.game;
  const Task& card = g.current();
  bool locked = g.phase == aq::FEEDBACK;
  vector<bool> results;
  for (const aq::LogEntry& e : g.log) if (e.round == g.round) results.push_back(e.correct);
  header(aq::roundLabel(g.round), aq::S(g.idx + 1) + "/" + aq::S((int)g.queue.size()), false);
  pathBar((int)g.queue.size(), results, g.idx, locked);
  aq::Misconception m;
  if (locked && !g.lastCorrect) m = aq::causeOf(card, g.log.back().selected);
  questionLayout(card, g.selected, locked, g.lastCorrect, m, g.idx + 1 >= (int)g.queue.size());
}

void drawResult() {
  aq::Game& g = app.game;
  const aq::RoundResult& last = g.history.back();
  bool finished = g.finished();
  bool perfectFirst = finished && g.history.size() == 1;
  Mood mood = perfectFirst ? M_EXCITED : finished ? M_CELEBRATING : M_SAD;
  header(aq::roundLabel(last.round), T("итог", "қорытынды", "result"), false);

  sprite(2, 17, mood);
  font(F_BIG);
  text(54, 18, aq::S(last.correct) + " / " + aq::S(last.total), C_AMBER);
  font(F_SMALL);
  text(55, 38, T("верных", "дұрыс", "correct"), C_MUTED);
  if (finished) {
    iconSpark(54, 49, C_OK);
    font(F_SMALL);
    vector<string> fl = wrapTft(T("Тренировка завершена!", "Жаттығу аяқталды!", "Training complete!"), 62);
    int yy = 49;
    for (const string& l : fl) { text(64, yy, l, C_OK); yy += 8; }
  }

  vector<TextLine> lines;
  string verdict = perfectFirst ? T("Все задачи с первой попытки!", "Барлық есеп бірінші әрекеттен!", "All problems on the first try!")
                 : finished ? T("Все ошибки исправлены.", "Барлық қате түзетілді.", "All mistakes fixed.")
                 : T("Ошибок осталось: ", "Қалған қате: ", "Mistakes left: ") + aq::S((int)g.wrong.size()) +
                   T(". Повторим только эти задачи.", ". Тек осы есептерді қайталаймыз.", ". We'll retry only these problems.");
  addWrapped(lines, verdict, C_CREAM, F_BODY);
  lines.push_back({ T("История раундов", "Раундтар тарихы", "Round history"), C_ORANGE, fBold(), "" });
  for (const aq::RoundResult& r : g.history)
    lines.push_back({ aq::roundLabel(r.round), C_WHITE, F_SMALL, aq::S(r.correct) + "/" + aq::S(r.total) });
  vector<aq::CauseCount> mis = aq::summarize(g);
  if (!mis.empty()) {
    lines.push_back({ T("Причины ошибок", "Қате себептері", "Error causes"), C_ORANGE, fBold(), "" });
    for (const aq::CauseCount& c : mis)
      addWrapped(lines, "- " + c.m.title + (c.count > 1 ? " (x" + aq::S(c.count) + ")" : ""), C_MUTED, F_BODY);
  }
  scrollArea(lines, 68, SCR_H - 15);
  string ok = finished ? T("закрепить", "бекіту", "practice") : T("повтор", "қайталау", "retry");
  hintBar({ { IC_OK, ok }, { IC_UD, "" }, { IC_LEFT, hMenu() } });
}

void drawPractice() {
  Practice& p = app.p;
  if (p.phase == 2) {
    header(T("Закрепление", "Бекіту", "Practice"), T("итог", "қорытынды", "result"), true);
    sprite(2, 17, p.correct == PRACTICE_SIZE ? M_EXCITED : M_PLAYFUL);
    font(F_BIG);
    text(54, 18, aq::S(p.correct) + " / " + aq::S(PRACTICE_SIZE), C_AMBER);
    font(F_SMALL);
    text(55, 38, T("новые задачи", "жаңа есептер", "new tasks"), C_MUTED);
    vector<TextLine> lines;
    addWrapped(lines, T("Задачи подобрала ML-модель под твои ошибки, ответы вычислены программой. История основной тренировки не изменилась.",
                        "Есептерді ML-модель сенің қателеріңе қарай таңдады, жауаптарды бағдарлама есептеді. Негізгі жаттығу тарихы өзгерген жоқ.",
                        "The ML model picked these tasks for your mistakes; the answers were computed by the program. Your main history did not change."),
               C_CREAM, F_BODY);
    scrollArea(lines, 68, SCR_H - 15);
    hintBar({ { IC_OK, T("ещё", "тағы", "more") }, { IC_LEFT, T("к итогам", "қорытынды", "results") } });
    return;
  }
  const Task& t = p.task;
  bool locked = p.phase == 1;
  header(aq::skillName(t.skill), aq::S(p.idx + 1) + "/" + aq::S(PRACTICE_SIZE), true);
  pathBar(PRACTICE_SIZE, p.results, p.idx, locked);
  aq::Misconception m;
  if (locked && !p.lastCorrect && p.selected >= 0) m = t.mis[p.selected];
  questionLayout(t, p.selected, locked, p.lastCorrect, m, p.idx + 1 >= PRACTICE_SIZE);
}

// ------------------------------------------------------------------ язык, подсказки, меню
static const char* const LANG_NAMES[3] = { "Русский", "Қазақша", "English" };

void drawLang() {
  static const uint8_t stars[][2] = { { 12, 30 }, { 30, 14 }, { 100, 24 }, { 116, 44 }, { 8, 70 }, { 120, 64 } };
  for (auto& s : stars) canvas.drawPixel(s[0], s[1], C_CREAM);
  font(F_BIG);
  textC(SCR_W / 2, 3, "AlgoQuest", C_AMBER);
  sprite((SCR_W - NOX_SPRITE) / 2, 24, M_HAPPY);
  font(F_SMALL);
  textC(SCR_W / 2, 76, "Тіл / Язык / Language", C_MUTED);
  menuList({ LANG_NAMES[0], LANG_NAMES[1], LANG_NAMES[2] }, app.langCursor, 88, 16);
  hintBar({ { IC_UD, "" }, { IC_OK, "OK" } });
}

void drawHelp() {
  font(F_BIG);
  textC(SCR_W / 2, 3, T("Управление", "Басқару", "Controls"), C_AMBER);
  struct Row { HintIcon ic; string s; };
  vector<Row> rows3 = {
    { IC_UD,    T("следующий ответ или пункт, листать текст", "келесі жауап не пункт, мәтінді айналдыру", "next answer or item, scroll text") },
    { IC_OK,    T("ответить, выбрать, далее", "жауап беру, таңдау, әрі қарай", "answer, select, next") },
    { IC_LEFT,  T("назад и меню; после ответа - решение по шагам", "артқа және мәзір; жауаптан кейін - қадамдап шешім", "back and menu; after answering - step-by-step solution") } };
  vector<Row> rows = {
    { IC_UD,    T("джойстик или кнопки: выбор, листать", "джойстик не батырма: таңдау, айналдыру", "joystick or buttons: choose, scroll") },
    { IC_OK,    T("нажать джойстик: ответить, далее", "джойстикті басу: жауап беру, әрі қарай", "press joystick: answer, next") },
    { IC_RIGHT, T("вправо: решение по шагам", "оңға: шешімді қадамдап көру", "right: solution step by step") },
    { IC_LEFT,  T("влево: назад и меню", "солға: артқа және мәзір", "left: back and menu") } };
  int y = 28;
  font(F_BODY);
  if (THREE_BUTTONS) rows = rows3;
  for (const Row& r : rows) {
    vector<string> ls = wrapTft(r.s, SCR_W - 22);
    canvas.fillRoundRect(2, y - 2, SCR_W - 4, (int)ls.size() * 11 + 4, 3, C_PANEL);
    controlIcon(r.ic, 6, y + 4);
    int yy = y;
    for (const string& l : ls) { text(18, yy, l, C_CREAM); yy += 11; }
    y = yy + 6;
  }
  font(F_SMALL);
  vector<string> foot = wrapTft(T("Внизу экрана всегда есть подсказка.", "Экранның төменгі жағында әрқашан кеңес бар.",
                                  "Hints are always at the bottom."), SCR_W - 8);
  for (const string& l : foot) { if (y + 9 > SCR_H - 15) break; textC(SCR_W / 2, y, l, C_DIM); y += 9; }
  hintBar({ { IC_OK, app.started ? T("продолжить", "жалғастыру", "continue") : T("начать", "бастау", "start") } });
}

vector<MenuItem> menuItems() {
  vector<MenuItem> v = { MI_CONTINUE };
  if (app.p.active) v.push_back(MI_EXIT_PRACTICE);
  v.push_back(MI_RESTART); v.push_back(MI_LANG); v.push_back(MI_HELP);
  return v;
}
string menuLabel(MenuItem m) {
  switch (m) {
    case MI_CONTINUE:      return T("Продолжить", "Жалғастыру", "Continue");
    case MI_EXIT_PRACTICE: return T("К итогам", "Қорытындыға", "To results");
    case MI_RESTART:       return T("Начать заново", "Қайта бастау", "Restart");
    case MI_LANG:          return T("Язык", "Тіл", "Language");
    default:               return T("Управление", "Басқару", "Controls");
  }
}

void drawMenu() {
  font(F_BIG);
  textC(SCR_W / 2, 4, T("Меню", "Мәзір", "Menu"), C_AMBER);
  vector<string> labels;
  for (MenuItem m : menuItems()) labels.push_back(menuLabel(m));
  menuList(labels, app.menuCursor, 30, 18);
  hintBar({ { IC_UD, "" }, { IC_OK, T("выбрать", "таңдау", "select") }, { IC_LEFT, hBack() } });
}

void renderTft() {
  canvas.fillScreen(C_BG);
  switch (app.screen) {
    case SC_LANG: drawLang(); break;
    case SC_HELP: drawHelp(); break;
    case SC_MENU: drawMenu(); break;
    case SC_PLAY:
      if (app.p.active) drawPractice();
      else if (app.game.phase == aq::RESULT) drawResult();
      else drawQuestion();
      break;
  }
  tft.drawRGBBitmap(0, 0, canvas.getBuffer(), SCR_W, SCR_H);
}

// ------------------------------------------------------------------ OLED 1: Нокс
Mood currentMood() {
  if (app.screen == SC_LANG || app.screen == SC_HELP) return M_HAPPY;
  if (app.screen == SC_MENU) return M_PLAYFUL;
  if (app.p.active) {
    Practice& p = app.p;
    if (p.phase == 2) return p.correct == PRACTICE_SIZE ? M_EXCITED : M_PLAYFUL;
    if (p.phase == 1) return p.lastCorrect ? M_HAPPY : M_CONFUSED;
    return M_PLAYFUL;
  }
  aq::Game& g = app.game;
  if (g.phase == aq::FEEDBACK) return g.lastCorrect ? M_HAPPY : M_CONFUSED;
  if (g.phase == aq::RESULT) {
    if (g.finished()) return g.history.size() == 1 ? M_EXCITED : M_CELEBRATING;
    return M_SAD;
  }
  return M_THINKING;
}

string currentSpeech() {
  if (app.speechUntil && millis() < app.speechUntil) return app.speechOverride;
  if (app.screen == SC_LANG) return "Сәлем! Привет! Hi! Мен Нокс.";
  if (app.screen == SC_HELP) return T("Вот как мной управлять!", "Мені былай басқарасың!", "Here's how to control me!");
  if (app.screen == SC_MENU) return T("Пауза. Что делаем?", "Үзіліс. Не істейміз?", "Paused. What next?");
  if (app.p.active) {
    Practice& p = app.p;
    if (p.phase == 2) return p.correct == PRACTICE_SIZE ? T("Идеально! Все новые задачи решены!", "Керемет! Барлық жаңа есеп шешілді!", "Perfect! All new tasks solved!")
                                                        : T("Хорошая работа! Ещё серию?", "Жақсы жұмыс! Тағы бір серия ма?", "Good job! Another round?");
    if (p.phase == 1) {
      if (p.lastCorrect) return T("Верно!", "Дұрыс!", "Correct!");
      const aq::Misconception& m = p.task.mis[p.selected];
      return m.valid() ? m.title : string(T("Неверно. Смотри разбор.", "Қате. Талдауды қара.", "Wrong. See the explanation."));
    }
    return p.reason;
  }
  aq::Game& g = app.game;
  if (g.phase == aq::FEEDBACK) {
    if (g.lastCorrect) return T("Верно! Так держать.", "Дұрыс! Жарайсың.", "Correct! Keep it up.");
    aq::Misconception m = aq::causeOf(g.current(), g.log.back().selected);
    return m.valid() ? T("Похоже, причина: ", "Себебі, шамасы: ", "Likely cause: ") + m.title
                     : string(T("Неверно. Смотри разбор.", "Қате. Талдауды қара.", "Wrong. See the explanation."));
  }
  if (g.phase == aq::RESULT) {
    if (g.finished()) return g.history.size() == 1 ? T("Все задачи с первой попытки!", "Барлық есеп бірінші әрекеттен!", "All problems on the first try!")
                                                   : T("Все ошибки исправлены!", "Барлық қате түзетілді!", "All mistakes fixed!");
    return T("Повторим только ошибки. У тебя получится!", "Тек қателерді қайталаймыз. Сен істей аласың!", "Let's retry only the mistakes. You can do it!");
  }
  if (g.round > 0) return T("Это задача, где была ошибка. Попробуем ещё раз!", "Бұл қате кеткен есеп. Тағы байқап көрейік!", "You missed this problem before. Let's try again!");
  if (g.idx == 0) return THREE_BUTTONS
    ? T("Привет! Я Нокс. Кнопка ^ выбирает ответ, > отвечает.", "Сәлем! Мен Нокспын. ^ жауап таңдайды, > жауап береді.", "Hi! I'm Nox. ^ picks an answer, > answers.")
    : T("Привет! Я Нокс. Выбери ответ и нажми джойстик.", "Сәлем! Мен Нокспын. Жауапты таңдап, джойстикті бас.", "Hi! I'm Nox. Pick an answer and press the joystick.");
  return T("Не спеши: представь, что делает каждая команда.", "Асықпа: әр команда не істейтінін елестет.", "Take your time: imagine what each command does.");
}

void noxEyeRound(U8G2& d, int x, int y, bool blink, int lookY = 1) {
  if (blink) { d.drawHLine(x - 4, y + 1, 9); d.drawHLine(x - 4, y + 2, 9); return; }
  d.drawFilledEllipse(x, y, 4, 5);
  d.setDrawColor(0); d.drawDisc(x, y + lookY, 1); d.setDrawColor(1);
}
void noxEyeHappy(U8G2& d, int x, int y) {   // ^
  for (int k = 0; k < 2; k++) { d.drawLine(x - 4, y + 2 + k, x, y - 2 + k); d.drawLine(x, y - 2 + k, x + 4, y + 2 + k); }
}
void noxEyeStar(U8G2& d, int x, int y) {
  d.drawLine(x, y - 5, x, y + 5); d.drawLine(x - 5, y, x + 5, y);
  d.drawLine(x - 2, y - 2, x + 2, y + 2); d.drawLine(x - 2, y + 2, x + 2, y - 2);
  d.drawDisc(x, y, 1);
}
void noxSparkle(U8G2& d, int x, int y, int r) {
  d.drawLine(x - r, y, x + r, y); d.drawLine(x, y - r, x, y + r);
}

// Нокс рисуется примитивами: шляпа, тёмное лицо со светящимися глазами, плащ с застёжкой.
void drawNox(U8G2& d, Mood mood, uint32_t t) {
  const int cx = 29;
  int oy = 0;
  if (mood == M_CELEBRATING || mood == M_EXCITED) oy = (int)lround(2 * sin(t / 140.0));
  else if (mood == M_HAPPY || mood == M_PLAYFUL) oy = (int)lround(sin(t / 260.0));
  bool blink = (t % 3200) < 140;

  // плащ
  d.drawLine(cx - 13, 52 + oy, cx - 19, 63); d.drawLine(cx + 13, 52 + oy, cx + 19, 63);
  d.drawHLine(cx - 19, 63, 39);
  d.drawLine(cx, 54 + oy, cx - 6, 63); d.drawLine(cx, 54 + oy, cx + 6, 63);
  d.drawDisc(cx, 56 + oy, 2);
  // лицо (контур, внутри — темнота)
  d.drawEllipse(cx, 39 + oy, 19, 15);
  d.setDrawColor(0); d.drawBox(cx - 20, 20 + oy, 41, 8); d.setDrawColor(1);
  // шляпа: конус с загнутым кончиком, лента, поля
  d.drawTriangle(cx - 16, 23 + oy, cx + 15, 23 + oy, cx + 5, 2 + oy);
  d.drawLine(cx + 5, 2 + oy, cx + 12, 5 + oy); d.drawLine(cx + 12, 5 + oy, cx + 13, 9 + oy);
  d.setDrawColor(0); d.drawBox(cx - 14, 17 + oy, 28, 2); d.setDrawColor(1);
  d.drawFilledEllipse(cx, 24 + oy, 28, 4);

  int ey = 36 + oy, lx = cx - 8, rx = cx + 8, my = 46 + oy;
  switch (mood) {
    case M_THINKING:
      d.drawHLine(lx - 4, ey + 1, 9); d.drawHLine(lx - 4, ey + 2, 9);
      noxEyeRound(d, rx, ey, blink, -2);
      d.drawHLine(cx + 1, my, 4);
      for (int i = 0; i < 3; i++) if ((t / 350) % 4 > (uint32_t)i) d.drawDisc(48 + i * 4, 8 - i * 2, 1);
      break;
    case M_HAPPY:
      noxEyeHappy(d, lx, ey); noxEyeHappy(d, rx, ey);
      d.drawDisc(cx, my, 3, U8G2_DRAW_LOWER_LEFT | U8G2_DRAW_LOWER_RIGHT);
      break;
    case M_CONFUSED:
      noxEyeRound(d, lx, ey, blink);
      if (blink) { d.drawHLine(rx - 2, ey + 1, 5); } else d.drawDisc(rx, ey + 1, 2);
      d.drawCircle(cx + 2, my + 1, 1);
      d.setFont(u8g2_font_6x12_t_cyrillic); d.setFontPosTop();
      d.drawStr(50, 2 + ((t / 400) % 2), "?");
      break;
    case M_SAD:
      d.drawFilledEllipse(lx, ey + 1, 4, 4); d.drawFilledEllipse(rx, ey + 1, 4, 4);
      d.setDrawColor(0); d.drawBox(lx - 5, ey - 4, 26, 4); d.setDrawColor(1);
      d.drawLine(lx - 4, ey - 2, lx + 3, ey - 4); d.drawLine(rx - 3, ey - 4, rx + 4, ey - 2);
      d.drawCircle(cx, my + 3, 3, U8G2_DRAW_UPPER_LEFT | U8G2_DRAW_UPPER_RIGHT);
      d.drawPixel(lx - 3, ey + 6 + (int)((t / 120) % 6));
      break;
    case M_EXCITED:
      noxEyeStar(d, lx, ey); noxEyeStar(d, rx, ey);
      d.drawDisc(cx, my, 3, U8G2_DRAW_LOWER_LEFT | U8G2_DRAW_LOWER_RIGHT);
      if ((t / 300) % 2) { noxSparkle(d, 4, 12, 2); noxSparkle(d, 54, 34, 2); }
      else { noxSparkle(d, 6, 40, 2); noxSparkle(d, 52, 8, 2); }
      break;
    case M_PLAYFUL:
      noxEyeHappy(d, lx, ey); noxEyeRound(d, rx, ey, blink);
      d.drawDisc(cx, my, 3, U8G2_DRAW_LOWER_LEFT | U8G2_DRAW_LOWER_RIGHT);
      d.setDrawColor(0); d.drawDisc(cx + 1, my + 2, 1); d.setDrawColor(1);
      break;
    case M_CELEBRATING:
      noxEyeHappy(d, lx, ey); noxEyeHappy(d, rx, ey);
      d.drawDisc(cx, my, 4, U8G2_DRAW_LOWER_LEFT | U8G2_DRAW_LOWER_RIGHT);
      for (int i = 0; i < 9; i++) {   // конфетти
        int px = (i * 37 + 5) % 58, py = (int)((i * 23 + t / 25) % 64);
        d.drawPixel(px, py); d.drawPixel(px + 1, py);
      }
      break;
  }
}

void renderNox() {
  if (!hasNox) return;
  U8G2& d = oledNox;
  uint32_t t = millis();
  d.clearBuffer();
  drawNox(d, currentMood(), t);
  d.drawRFrame(60, 0, 68, 64, 5);                    // облачко реплики
  d.drawLine(56, 34, 60, 30); d.drawLine(56, 34, 60, 38);
  d.setDrawColor(0); d.drawVLine(60, 31, 7); d.setDrawColor(1);
  d.setFont(F_OLED); d.setFontPosTop();
  u8g2_t* u = d.getU8g2();
  vector<string> lines = wrapText(fixGlyphs(currentSpeech(), u), 60, [&](const char* s) { return (int)d.getUTF8Width(s); });
  const int maxLines = 7;
  if ((int)lines.size() > maxLines) { lines.resize(maxLines); lines.back() += "..."; }
  int y = 32 - (int)lines.size() * 8 / 2;
  for (const string& l : lines) { d.drawUTF8(64, y, l.c_str()); y += 8; }
  d.sendBuffer();
}

// ------------------------------------------------------------------ OLED 2: знания
void renderStats() {
  if (!hasStats) return;
  U8G2& d = oledStats;
  u8g2_t* u = d.getU8g2();
  const aq::Analysis& r = app.an;
  bool any = !correctness().empty();
  d.clearBuffer();
  d.setFont(F_OLED); d.setFontPosTop();
  auto put = [&](int x, int y, const string& s) { d.drawUTF8(x, y, fixGlyphs(s, u).c_str()); };
  auto putR = [&](int rx, int y, const string& s) { string f = fixGlyphs(s, u); d.drawUTF8(rx - d.getUTF8Width(f.c_str()), y, f.c_str()); };
  int avg = aq::jsRound((r.mastery[0] + r.mastery[1] + r.mastery[2]) / 3 * 100);
  put(0, 0, T("Освоение (BKT)", "Меңгеру (BKT)", "Mastery (BKT)"));
  putR(127, 0, aq::S(avg) + "%");
  d.drawHLine(0, 9, 128);
  for (int s = 0; s < aq::SKILL_COUNT; s++) {
    int y = 12 + s * 11;
    bool weak = any && s == r.weakest && r.mastery[s] < 0.6;
    if (weak) { d.drawBox(0, y - 1, 61, 9); d.setDrawColor(0); }
    put(1, y, aq::skillName(s));
    d.setDrawColor(1);
    d.drawFrame(63, y, 40, 7);
    d.drawBox(64, y + 1, (38 * r.percent[s] + 50) / 100, 5);
    putR(127, y, aq::S(r.percent[s]) + "%");
  }
  d.drawHLine(0, 47, 128);
  int cur, best; streaks(cur, best);
  d.drawCircle(4, 56, 4); d.drawCircle(4, 56, 2); d.drawPixel(4, 56);          // цель: карточки
  put(11, 53, aq::S(solvedCards()) + "/" + aq::S((int)app.game.tasks.size()));
  d.drawTriangle(46, 61, 54, 61, 50, 50); d.drawDisc(50, 59, 3);               // серия
  put(57, 53, aq::S(cur) + " (" + aq::S(best) + ")");
  d.drawTriangle(100, 54, 108, 54, 104, 61); d.drawBox(101, 51, 7, 3);         // кристаллы
  put(111, 53, aq::S(totalCorrect()));
  d.sendBuffer();
}

// ------------------------------------------------------------------ звук
void beep(int times) {
#if BUZZER_PIN >= 0
  pendingBeeps += times;
#else
  (void)times;
#endif
}

void serviceBeeps() {
#if BUZZER_PIN >= 0
  if (pendingBeeps > 0 && millis() >= nextBeepAt) {
    tone(BUZZER_PIN, 880, 150);
    pendingBeeps--;
    nextBeepAt = millis() + 220;
  }
#endif
}

void say(const string& s, uint32_t ms) {
  app.speechOverride = s;
  app.speechUntil = millis() + ms;
}

// ------------------------------------------------------------------ действия (как в ui.js)
void resetView() { app.traceOpen = false; app.traceStep = 0; app.scroll = 0; }

void startPractice() {
  refreshAnalysis();
  Practice& p = app.p;
  p = Practice();
  p.active = true;
  p.task = app.an.nextTask;
  p.reason = app.an.reason;
  resetView();
}

void restart() {
  app.seed = (uint32_t)random(1, 1000000007);       // новый набор задач при каждом запуске
  app.game = aq::Game();
  app.game.setTasks(aq::buildRound(app.seed, ROUND_SIZE));
  app.p = Practice();
  app.practiceAnswers.clear();
  resetView();
}

void doPrimary() {
  Practice& p = app.p;
  if (p.active) {
    if (p.phase == 0 && p.selected >= 0) {
      p.lastCorrect = p.task.options[p.selected] == p.task.answer;
      if (p.lastCorrect) p.correct++;
      p.results.push_back(p.lastCorrect);
      p.phase = 1;
      app.practiceAnswers.push_back({ p.task, p.task.options[p.selected] });
    } else if (p.phase == 1) {
      if (p.idx + 1 < PRACTICE_SIZE) {
        refreshAnalysis();
        p.task = app.an.nextTask; p.reason = app.an.reason;
        p.idx++; p.selected = -1; p.phase = 0;
      } else p.phase = 2;
      resetView();
    } else if (p.phase == 2) {
      startPractice();
    }
    return;
  }
  aq::Game& g = app.game;
  if (g.phase == aq::QUESTION) g.confirm();
  else if (g.phase == aq::FEEDBACK) { g.next(); resetView(); }
  else if (g.phase == aq::RESULT) {
    if (g.finished()) startPractice();
    else { g.startRetry(); resetView(); }
  }
}

void selectOption(int i) {
  Practice& p = app.p;
  if (p.active) { if (p.phase == 0 && i >= 0 && i < p.task.nOpts) p.selected = i; return; }
  app.game.select(i);
}

const Task* lockedTask() {
  if (app.p.active) return app.p.phase == 1 ? &app.p.task : nullptr;
  return app.game.phase == aq::FEEDBACK ? &app.game.current() : nullptr;
}

void traceStepKey(const Task& t) {
  int last = (int)aq::trace(t).size() - 1;
  if (!app.traceOpen) { app.traceOpen = true; app.traceStep = 0; }
  else if (app.traceStep < last) app.traceStep++;
  else { app.traceOpen = false; return; }
  if (t.type == aq::T_LOOP && !t.sum) {
    beep(t.k);
    say(t.k == 1 ? string(T("Дзынь!", "Дың!", "Beep!")) : T("Дзынь x", "Дың x", "Beep x") + aq::S(t.k) + "!", 900);
  }
}

void openMenu() { app.menuCursor = 0; app.screen = SC_MENU; }

void setLanguage(int l) {
  bool changed = aq::lang() != l;
  aq::lang() = l;
  if (changed || !app.started) restart();   // задачи собираются на выбранном языке
}

void playKey(Key k) {
  // Разбор по шагам открыт
  if (app.traceOpen) {
    const Task* t = lockedTask();
    if (k == KEY_LEFT) app.traceOpen = false;
    else if ((k == KEY_OK || k == KEY_RIGHT) && t) traceStepKey(*t);
    return;
  }
  bool question = app.p.active ? app.p.phase == 0 : app.game.phase == aq::QUESTION;
  if (question) {
    int n = app.p.active ? app.p.task.nOpts : app.game.current().nOpts;
    int sel = app.p.active ? app.p.selected : app.game.selected;
    if (k == KEY_UP) selectOption(sel <= 0 ? n - 1 : sel - 1);
    else if (k == KEY_DOWN) selectOption(sel < 0 || sel >= n - 1 ? 0 : sel + 1);
    else if (k == KEY_OK || k == KEY_RIGHT) { if (sel < 0) selectOption(0); else doPrimary(); }
    else if (k == KEY_LEFT) openMenu();
    return;
  }
  if (k == KEY_UP) { if (app.scroll > 0) app.scroll--; return; }
  if (k == KEY_DOWN) {
    if (app.scroll < app.maxScroll) app.scroll++;
    else if (THREE_BUTTONS) app.scroll = 0;     // одной кнопкой листаем по кругу
    return;
  }
  if (const Task* t = lockedTask()) {                       // разбор ответа
    if (k == KEY_OK) doPrimary();
    else if (k == KEY_RIGHT) traceStepKey(*t);
    else if (k == KEY_LEFT) { if (THREE_BUTTONS) traceStepKey(*t); else openMenu(); }
    return;
  }
  if (app.p.active && app.p.phase == 2) {                   // итог закрепления
    if (k == KEY_OK || k == KEY_RIGHT) doPrimary();
    else if (k == KEY_LEFT) { app.p = Practice(); resetView(); }
    return;
  }
  if (k == KEY_OK || k == KEY_RIGHT) doPrimary();           // итог раунда
  else if (k == KEY_LEFT) openMenu();
}

void onKey(Key k) {
  if (k == KEY_BACK) k = KEY_LEFT;
  switch (app.screen) {
    case SC_LANG:
      if (k == KEY_UP) app.langCursor = (app.langCursor + 2) % 3;
      else if (k == KEY_DOWN) app.langCursor = (app.langCursor + 1) % 3;
      else if (k == KEY_OK || k == KEY_RIGHT) {
        setLanguage(app.langCursor);
        app.screen = app.started ? SC_PLAY : SC_HELP;   // первый запуск — сначала подсказки
      } else if (k == KEY_LEFT && app.started) app.screen = SC_MENU;
      break;
    case SC_HELP:
      if (k == KEY_OK || k == KEY_RIGHT || k == KEY_LEFT) { app.started = true; app.screen = SC_PLAY; }
      break;
    case SC_MENU: {
      vector<MenuItem> items = menuItems();
      int n = (int)items.size();
      if (k == KEY_UP) app.menuCursor = (app.menuCursor + n - 1) % n;
      else if (k == KEY_DOWN) app.menuCursor = (app.menuCursor + 1) % n;
      else if (k == KEY_LEFT) app.screen = SC_PLAY;
      else if (k == KEY_OK || k == KEY_RIGHT) {
        switch (items[app.menuCursor]) {
          case MI_CONTINUE: app.screen = SC_PLAY; break;
          case MI_EXIT_PRACTICE: app.p = Practice(); resetView(); app.screen = SC_PLAY; break;
          case MI_RESTART: restart(); app.screen = SC_PLAY; break;
          case MI_LANG: app.langCursor = aq::lang(); app.screen = SC_LANG; break;
          case MI_HELP: app.screen = SC_HELP; break;
        }
      }
      break;
    }
    case SC_PLAY:
      playKey(k);
      break;
  }
}

// ------------------------------------------------------------------ ввод: кнопки, джойстик, Serial
void handleKey(Key k) {
  onKey(k);
  refreshAnalysis();
  tftDirty = statsDirty = true;
}

struct Button { int pin; Key key; bool stable, last; uint32_t changed, nextRepeat; };
Button buttons[] = {
  // в режиме трёх кнопок ▲ двигает вперёд по кругу, ► работает как OK
  { BTN_UP_PIN, THREE_BUTTONS ? KEY_DOWN : KEY_UP, true, true, 0, 0 }, { BTN_DOWN_PIN, KEY_DOWN, true, true, 0, 0 },
  { BTN_LEFT_PIN, KEY_LEFT, true, true, 0, 0 }, { BTN_RIGHT_PIN, THREE_BUTTONS ? KEY_OK : KEY_RIGHT, true, true, 0, 0 },
  { JOY_SW_PIN, KEY_OK, true, true, 0, 0 },     { BTN_BACK_PIN, KEY_BACK, true, true, 0, 0 },
};

void pollButtons() {
  uint32_t now = millis();
  for (Button& b : buttons) {
    if (b.pin < 0) continue;
    bool v = digitalRead(b.pin);
    if (v != b.last) { b.last = v; b.changed = now; }
    if (v != b.stable && now - b.changed > 25) {
      b.stable = v;
      if (!v) { handleKey(b.key); b.nextRepeat = now + 450; }   // нажатие = LOW
    }
    // удержание ▲/▼ — автоповтор (удобно листать)
    if (!b.stable && (b.key == KEY_UP || b.key == KEY_DOWN) && now >= b.nextRepeat) {
      handleKey(b.key);
      b.nextRepeat = now + 150;
    }
  }
}

// Джойстик: наклон = стрелки ▲▼◄►, нажатие = OK.
// Центр калибруется при включении (не трогайте джойстик первые полсекунды).
struct Joy {
  bool enabled = false;
  int cx = 2048, cy = 2048;      // центр после калибровки
  int dir = -1;                  // текущее направление (Key) или -1
  uint32_t nextRepeat = 0;
  bool debug = false;
  uint32_t nextDebug = 0;
} joy;

int joyRead(int pin) {
  long sum = 0;
  for (int i = 0; i < 4; i++) sum += analogRead(pin);
  return (int)(sum / 4);
}

void joyBegin() {
#if JOY_X_PIN >= 0 && JOY_Y_PIN >= 0
  analogReadResolution(12);
  long sx = 0, sy = 0;
  for (int i = 0; i < 16; i++) { sx += analogRead(JOY_X_PIN); sy += analogRead(JOY_Y_PIN); delay(2); }
  joy.cx = sx / 16; joy.cy = sy / 16;
  // Если ось «прилипла» к 0 или 4095 — скорее всего, не тот пин или нет питания джойстика.
  bool ok = joy.cx > 600 && joy.cx < 3500 && joy.cy > 600 && joy.cy < 3500;
  joy.enabled = ok;
  Serial.printf("Joystick: center X=%d Y=%d -> %s\n", joy.cx, joy.cy,
                ok ? "ok" : "DISABLED (check VRx/VRy pins and 3.3V/GND). Send 'j' to see raw values.");
#endif
}

// Направление по наклону: берём ось, отклонённую сильнее; мёртвая зона — JOY_DEADZONE.
int joyDirection(int x, int y) {
  int dx = x - joy.cx, dy = y - joy.cy;
#if JOY_SWAP_XY
  std::swap(dx, dy);
#endif
#if JOY_INVERT_X
  dx = -dx;
#endif
#if JOY_INVERT_Y
  dy = -dy;
#endif
  if (abs(dx) < JOY_DEADZONE && abs(dy) < JOY_DEADZONE) return -1;
  if (abs(dy) >= abs(dx)) return dy < 0 ? KEY_UP : KEY_DOWN;
  return dx < 0 ? KEY_LEFT : KEY_RIGHT;
}

void pollJoystickAxes() {
#if JOY_X_PIN >= 0 && JOY_Y_PIN >= 0
  uint32_t now = millis();
  int x = joyRead(JOY_X_PIN), y = joyRead(JOY_Y_PIN);
  if (joy.debug && now >= joy.nextDebug) {
    joy.nextDebug = now + 250;
    Serial.printf("JOY raw X=%4d Y=%4d SW=%d | dir=%d\n", x, y, JOY_SW_PIN >= 0 ? digitalRead(JOY_SW_PIN) : -1, joyDirection(x, y));
  }
  if (!joy.enabled) return;
  int d = joyDirection(x, y);
  if (d != joy.dir) {                         // новый наклон — сразу одно нажатие
    joy.dir = d;
    if (d >= 0) { handleKey((Key)d); joy.nextRepeat = now + 420; }
    return;
  }
  // держим ▲/▼ — автоповтор (листать текст, бегать по вариантам); ◄/► — только один раз
  if (d == KEY_UP || d == KEY_DOWN) {
    if (now >= joy.nextRepeat) { handleKey((Key)d); joy.nextRepeat = now + 170; }
  }
#endif
}

// 'p' в мониторе порта — показать все аналоговые пины ADC1: помогает найти, куда подключён джойстик.
void printAdcPins() {
  const int pins[] = { 32, 33, 34, 35, 36, 39 };
  Serial.print("ADC1:");
  for (int p : pins) Serial.printf("  GPIO%d=%d", p, analogRead(p));
  Serial.println();
}

void pollSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == 'w') handleKey(KEY_UP);
    else if (c == 's') handleKey(KEY_DOWN);
    else if (c == 'a') handleKey(KEY_LEFT);
    else if (c == 'd') handleKey(KEY_RIGHT);
    else if (c == '\r' || c == '\n' || c == ' ') handleKey(KEY_OK);
    else if (c == 'j') { joy.debug = !joy.debug; Serial.println(joy.debug ? "Joystick debug ON" : "Joystick debug OFF"); }
    else if (c == 'p') printAdcPins();
  }
}

// ------------------------------------------------------------------ setup / loop
bool i2cPresent(uint8_t addr) {
  Wire.beginTransmission(addr);
  return Wire.endTransmission() == 0;
}

void setup() {
  Serial.begin(115200);
  for (Button& b : buttons) if (b.pin >= 0) pinMode(b.pin, INPUT_PULLUP);
  joyBegin();

  tft.initR(TFT_TAB);
  tft.setRotation(TFT_ROTATION);
  tft.setSPISpeed(TFT_SPI_HZ);
  tft.fillScreen(C_BG);
  fontEngineBegin();

  Wire.begin(I2C_SDA, I2C_SCL);
  hasNox = i2cPresent(OLED_NOX_ADDR);
  hasStats = i2cPresent(OLED_STATS_ADDR);
  Serial.printf("OLED Nox 0x%02X: %s, OLED stats 0x%02X: %s\n",
                OLED_NOX_ADDR, hasNox ? "ok" : "NOT FOUND", OLED_STATS_ADDR, hasStats ? "ok" : "NOT FOUND");
  oledNox.setI2CAddress(OLED_NOX_ADDR << 1);
  oledStats.setI2CAddress(OLED_STATS_ADDR << 1);
  if (hasNox) { oledNox.begin(); oledNox.setBusClock(400000); }
  if (hasStats) { oledStats.begin(); oledStats.setBusClock(400000); }

  app.seed = (uint32_t)random(1, 1000000007);   // задачи разные от запуска к запуску
  refreshAnalysis();
  Serial.println("AlgoQuest ready. Serial: w/s/a/d = arrows, Enter = OK, j = joystick debug, p = scan ADC pins.");
}

void loop() {
  pollButtons();
  pollJoystickAxes();
  pollSerial();
  serviceBeeps();

  if (tftDirty) { tftDirty = false; renderTft(); }
  if (statsDirty) { statsDirty = false; renderStats(); }

  static uint32_t nextNoxFrame = 0;
  if (millis() >= nextNoxFrame) { nextNoxFrame = millis() + 80; renderNox(); }   // ~12 кадров/с
}
