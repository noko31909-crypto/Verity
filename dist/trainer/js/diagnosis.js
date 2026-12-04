// Диагностика заблуждений: каждый неверный вариант — типичная причина ошибки.
(function (root) {
  'use strict';

  const SKILLS = {
    assign: 'Присваивание',
    loop: 'Циклы',
    compare: 'Сравнения'
  };

  // cardId → неверный вариант → заблуждение и подсказка.
  const MISCONCEPTIONS = {
    1: {
      '3': {
        code: 'assign-no-change',
        title: 'Кажется, что присваивание не меняет переменную',
        hint: 'Команда x = x + 2 читается справа налево: сначала считаем x + 2 = 5, потом кладём 5 обратно в x. Старое значение 3 заменяется.'
      },
      '6': {
        code: 'assign-wrong-op',
        title: 'Перепутана операция или ответ угадан',
        hint: 'В команде стоит «+», а не «×»: 3 + 2 = 5. Проверьте операцию перед вычислением.'
      }
    },
    2: {
      '1': {
        code: 'loop-once',
        title: 'Кажется, что тело цикла выполняется один раз',
        hint: '«Повторить 4 раза» значит, что команда внутри выполнится на каждом из четырёх повторов, а не один раз.'
      },
      '3': {
        code: 'loop-off-by-one',
        title: 'Ошибка на единицу (off-by-one)',
        hint: 'Посчитайте повторы по одному: 1-й, 2-й, 3-й, 4-й. На каждом — сигнал, значит, сигналов 4.'
      }
    },
    3: {
      'Незачёт': {
        code: 'compare-strict',
        title: 'Знак ≥ перепутан со знаком >',
        hint: '≥ читается «больше или равно». 70 ≥ 70 — верно, поэтому 70 баллов дают зачёт. А вот 69 ≥ 70 — неверно.'
      }
    }
  };

  function diagnose(cardId, selected) {
    const byCard = MISCONCEPTIONS[cardId];
    return (byCard && byCard[selected]) || null;
  }

  // Сводка по логу ответов: какие заблуждения встречались и сколько раз.
  function summarize(log) {
    const counts = {};
    for (const e of log) {
      if (e.correct) continue;
      const m = e.misconception || diagnose(e.cardId, e.selected);
      if (!m) continue;
      counts[m.code] = counts[m.code] || { ...m, count: 0 };
      counts[m.code].count += 1;
    }
    return Object.values(counts).sort((a, b) => b.count - a.count);
  }

  const api = { SKILLS, MISCONCEPTIONS, diagnose, summarize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Diagnosis = api;
})(this);
