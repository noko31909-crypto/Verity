const cfProblems = [
  {
    id: "4/A",
    title: "Watermelon",
    en: "Can a watermelon of weight w be split into two positive, even-weight pieces?",
    ru: "Можно ли разделить арбуз весом w на две части положительного чётного веса?",
    ideas: [
      /even|parity|divisib.*(two|2)|%\s*2|ч[её]т|делится на (2|два)/i,
      /greater than (two|2)|more than (two|2)|>\s*2|at least (4|four)|except (two|2)|larger than (two|2)|больше (2|двух)|не рав(ен|но) (2|двум)|минимум (4|четыре)|от четыр[её]х/i,
    ],
    tips: [
      [
        "What can you say about the parity of the sum of two even weights? Try an odd total like 5.",
        "Какой будет сумма двух чётных весов? Проверь нечётный вес, например 5.",
      ],
      [
        "Try w = 2. Both pieces must weigh at least 2. What lower bound does that give you?",
        "Проверь w = 2. Каждая часть весит хотя бы 2. Каким должен быть минимальный общий вес?",
      ],
    ],
    check: [
      "Test both parts of your condition with 2, 4 and 7. For an even weight of at least 4, explain why taking 2 kilos for the first piece always works.",
      "Проверь оба условия для 2, 4 и 7. Объясни, почему при чётном весе от 4 кг можно всегда взять 2 кг в первую часть.",
    ],
    cases: [
      ["2", "NO"],
      ["8", "YES"],
      ["7", "NO"],
    ],
  },
  {
    id: "71/A",
    title: "Way Too Long Words",
    en: "Shorten each word longer than ten letters by keeping the first and last letters and counting the letters between them.",
    ru: "Сократи каждое слово длиннее десяти букв: оставь первую и последнюю буквы, а между ними укажи число пропущенных букв.",
    ideas: [
      /longer than (10|ten)|more than (10|ten)|>\s*10|больш[е]|длиннее|свыше/i,
      /minus (two|2)|-\s*2|between|middle|inner|минус (два|2)|между|внутр|без (первой|крайних)/i,
    ],
    tips: [
      [
        "Try a word of exactly ten letters. Should you abbreviate it, or print it intact?",
        "Возьми слово ровно из десяти букв. Нужно ли его сокращать?",
      ],
      [
        "You keep two letters. If the word length is n, how many letters did you remove?",
        "Две буквы сохраняются. Сколько букв пропущено, если длина слова равна n?",
      ],
    ],
    check: [
      "Trace your rule on “localization”. Check the first letter, the count of inner letters and the last letter in that order.",
      "Примени правило к слову localization. Проверь первую букву, число внутренних букв и последнюю букву.",
    ],
    cases: [
      ["1\nlocalization", "l10n"],
      ["1\nabcdefghij", "abcdefghij"],
      ["1\ninternationalization", "i18n"],
    ],
  },
  {
    id: "231/A",
    title: "Team",
    en: "Three friends give a 0 or 1 for each problem. Count how many problems at least two friends will solve confidently.",
    ru: "Для каждой задачи три друга указывают 0 или 1. Посчитай задачи, в решении которых уверены как минимум двое.",
    ideas: [
      /sum|add|count.*(one|1)|сумм|слож|склад|счита.*единиц/i,
      /at least (two|2)|two or more|>=\s*2|greater than (one|1)|хотя бы (два|двое|2)|не меньше (2|двух)|минимум (два|двое|2)/i,
    ],
    tips: [
      [
        "Focus on one row first. What single number tells you how many friends are confident?",
        "Возьми одну строку. Как одним числом выразить количество уверенных друзей?",
      ],
      [
        "Compare the rows 1 1 0 and 1 1 1. What condition accepts both rows and rejects 1 0 0?",
        "Сравни 1 1 0 и 1 1 1. Какое условие примет обе строки и отклонит 1 0 0?",
      ],
    ],
    check: [
      "With a qualifying row, add one to the total exactly once. Try the sample and check whether the all-ones row counts as one problem.",
      "Каждая подходящая строка добавляет к ответу единицу. Проверь пример: строка из трёх единиц — это одна задача.",
    ],
    cases: [
      ["3\n1 1 0\n1 1 1\n1 0 0", "2"],
      ["2\n0 0 0\n1 0 1", "1"],
      ["2\n0 0 1\n0 1 0", "0"],
    ],
  },
];
let voiceSession = null,
  voiceCapture = null,
  playback = null,
  recognition = null,
  speechEpoch = 0;
function stopVoice() {
  speechEpoch++;
  voiceCapture?.abort();
  voiceCapture=null;
  if (playback) { playback.pause(); playback=null; }
  if (recognition) {
    recognition.onend = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.abort();
    recognition = null;
  }
  window.speechSynthesis?.cancel();
}
function speakReply(text, lang) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "ru" ? "ru-RU" : "en-US";
  utterance.rate = 0.98;
  window.speechSynthesis.speak(utterance);
}
function normalizeOutput(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/^(yes|да)$/, "yes")
    .replace(/^(no|нет)$/, "no")
    .replace(/^(zero|ноль)$/, "0")
    .replace(/^(one|один|одна)$/, "1")
    .replace(/^(two|два|две)$/, "2");
}
function makeFeedback(problem, idea, lang) {
  const i = lang === "ru" ? 1 : 0,
    seen = problem.ideas.map((test) => test.test(idea));
  const tip = problem.tips[seen.indexOf(false)]?.[i] || problem.check[i];
  if (idea.length < 8)
    return (
      (i
        ? "Расскажи, какое условие ты хочешь проверить. "
        : "What condition would you check first? ") + tip
    );
  return tip;
}
function runVoice() {
  stopVoice();
  const v = (voiceSession ??= {
    idx: 0,
    lang: window.NoxelI18n ? (NoxelI18n.lang === "en" ? "en" : "ru") : /^ru/i.test(navigator.language) ? "ru" : "en",
    mode: "idea",
    threads: {},
    cases: {},
    solved: {},
    audio: true,
  });
  const p = cfProblems[v.idx],
    ru = v.lang === "ru",
    t = (en, rus) => (ru ? rus : en);
  const history = (v.threads[p.id] ??= []),
    testIndex = v.cases[p.id] ?? 0;
  const edit = document.querySelector("#page-content");
  edit.innerHTML =
    '<div class="voice-selects"><div><label for="problem">' +
    t("Problem", "Задача") +
    '</label><select id="problem">' +
    cfProblems
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === v.idx ? "selected" : "") +
          ">" +
          x.id.replace("/", "") +
          " · " +
          x.title +
          "</option>",
      )
      .join("") +
    '</select></div><div><label for="voice-lang">' +
    t("Language", "Язык") +
    '</label><select id="voice-lang"><option value="en">English</option><option value="ru">Русский</option></select></div></div>' +
    '<p class="problem-info">' +
    p[v.lang] +
    ' <a target="_blank" rel="noopener" href="https://codeforces.com/problemset/problem/' +
    p.id +
    '">' +
    t("Full problem", "Условие") +
    " ↗</a></p>" +
    '<div class="voice-mode"><button class="soft" id="idea-mode" aria-pressed="' +
    (v.mode === "idea") +
    '">' +
    t("Discuss idea", "Обсудить идею") +
    '</button><button class="soft" id="test-mode" aria-pressed="' +
    (v.mode === "test") +
    '">' +
    t("Try a test case", "Проверить пример") +
    "</button></div>" +
    (v.mode === "test"
      ? "<h3>" +
        t("Test input", "Входные данные") +
        " · " +
        (testIndex + 1) +
        '/3</h3><pre class="judge-input"></pre>'
      : "") +
    (v.mode === "idea" ? '<p class="voice-explainer" aria-live="polite"></p>' : "") +
    '<div class="transcript" id="thread" aria-live="polite"></div><form id="voice-form"><label for="idea">' +
    (v.mode === "idea"
      ? t("Tell Nox your approach", "Объясни Ноксу свою идею")
      : t("Expected output", "Какой будет вывод?")) +
    '</label><textarea id="idea" required maxlength="3000" placeholder="' +
    t("Speak or type here…", "Надиктуй или напиши…") +
    '"></textarea><div class="voice-controls"><button type="button" class="soft" id="dictate">' +
    icon("mic") +
    t("Speak", "Говорить") +
    '</button><button type="button" class="soft" id="audio" aria-pressed="' +
    v.audio +
    '" aria-label="' +
    t("Toggle spoken replies", "Озвучивать ответы") +
    '">' +
    icon("sound") +
    (v.audio ? t("On", "Вкл") : t("Off", "Выкл")) +
    '</button><button class="primary" type="submit">' +
    t("Send", "Отправить") +
    '</button></div></form><div class="voice-status" id="voice-status" role="status"></div>';
  const $ = (s) => edit.querySelector(s),
    status = $("#voice-status"),
    input = $("#idea");
  const micButton = $("#dictate");
  const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRecord = Boolean(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.AudioContext);
  let cloudVoice = false;
  let useRecorder = false;
  const explainer = $(".voice-explainer");
  function selectVoiceMode(available) {
    cloudVoice = available;
    useRecorder = available && canRecord;
    if (useRecorder) {
      explainer.textContent = t("Speak for up to 30 seconds, then send your idea. OpenAI transcribes it and generates Nox’s spoken reply.",
        "Говори до 30 секунд, затем отправь запись. OpenAI распознает речь и озвучит ответ Нокса.");
    } else if (Engine) {
      explainer.textContent = available
        ? t("Your browser takes dictation. Nox discusses the transcript using OpenAI.", "Браузер запишет идею под диктовку. Нокс обсудит её с помощью OpenAI.")
        : t("Your browser takes dictation. Nox uses this problem’s built-in hints.", "Нажми «Говорить» и продиктуй идею. Браузер распознает речь, а Нокс подберёт подсказку из этой задачи.");
    } else {
      explainer.textContent = t("Voice input is unavailable here. Type your idea below or open Voice Arena in a browser with dictation.",
        "Здесь голосовой ввод недоступен. Введи идею ниже или открой арену в браузере с поддержкой диктовки.");
    }
    micButton.disabled = !useRecorder && !Engine;
  }
  if (explainer) {
    micButton.disabled = true;
    explainer.textContent = t("Checking voice input…", "Проверяем голосовой ввод…");
    Promise.resolve(window.NoxelCloud?.recordedVoiceAvailable?.()).then(available => {
      if (input.isConnected) selectVoiceMode(available === true);
    });
  }
  if (v.mode === "test") $(".judge-input").textContent = p.cases[testIndex][0];
  function drawHistory() {
    const thread = $("#thread");
    thread.replaceChildren();
    for (const msg of history.slice(-8)) {
      const el = document.createElement("div");
      el.className = "message " + msg.role;
      const author = document.createElement("b");
      author.textContent = msg.role === "user" ? t("You", "Ты") : (msg.source || "Nox");
      el.append(author, document.createTextNode(msg.text));
      if (msg.audio) {
        const audio=document.createElement("audio");
        audio.controls=true;
        audio.preload="none";
        audio.setAttribute("aria-label",t("Replay Nox’s reply","Послушать ответ Нокса"));
        audio.src="data:audio/mpeg;base64,"+msg.audio;
        audio.onplay=()=>{if(playback!==audio) playback?.pause(); playback=audio;};
        el.append(audio);
      }
      thread.append(el);
    }
    thread.scrollTop = thread.scrollHeight;
  }
  drawHistory();
  $("#voice-lang").value = v.lang;
  $("#problem").onchange = (e) => {
    v.idx = Number(e.target.value);
    runVoice();
  };
  $("#voice-lang").onchange = (e) => {
    v.lang = e.target.value;
    runVoice();
  };
  $("#idea-mode").onclick = () => {
    v.mode = "idea";
    runVoice();
  };
  $("#test-mode").onclick = () => {
    v.mode = "test";
    runVoice();
  };
  $("#audio").onclick = (e) => {
    v.audio = !v.audio;
    e.currentTarget.setAttribute("aria-pressed", v.audio);
    e.currentTarget.innerHTML =
      icon("sound") + (v.audio ? t("On", "Вкл") : t("Off", "Выкл"));
    if (!v.audio) { playback?.pause(); window.speechSynthesis?.cancel(); }
  };
  const send = $("#voice-form button[type=submit]");
  async function submitIdea() {
    const idea = input.value.trim();
    if (!idea || send.disabled) return;
    stopVoice();
    $("#dictate").innerHTML = icon("mic") + t("Speak", "Говорить");
    let reply, source;
    if (v.mode === "idea") {
      const context = history
        .filter((x) => x.role === "user" && x.mode === "idea")
        .slice(-2)
        .map((x) => x.text)
        .concat(idea)
        .join(" ");
      reply = makeFeedback(p, context, v.lang);
      source = t("Local hint", "Локальная подсказка");
      if (cloudVoice) {
        const messages = history.filter(x => x.mode === "idea")
          .map(x => ({role:x.role === "user" ? "user" : "assistant", content:x.text}));
        messages.push({role:"user", content:idea});
        send.disabled = true;
        input.readOnly = true;
        $("#dictate").disabled = true;
        status.textContent = t("Nox is thinking…", "Нокс обдумывает ответ…");
        try {
          reply = await NoxelCloud.discuss({domain:"codeforces",problem:p.title+" · "+p[v.lang]},
            messages, v.lang);
          source = "Nox · OpenAI";
        } catch (error) {
          source = error.message === "login_required" ? t("Sign in to chat · Local hint","Войди для обсуждения · Локальная подсказка") : error.message === "quota" ? t("Daily AI limit · Local hint","Дневной лимит ИИ · Локальная подсказка")
            : t("AI unavailable · Local hint","ИИ недоступен · Локальная подсказка");
        } finally {
          send.disabled = false;
          input.readOnly = false;
          if (input.isConnected) micButton.disabled = !useRecorder && !Engine;
        }
        if (!input.isConnected) return;
      }
    } else {
      const current = v.cases[p.id] ?? 0,
        correct =
          normalizeOutput(idea) === normalizeOutput(p.cases[current][1]);
      reply = correct
        ? t(
            "Correct! You matched the expected output.",
            "Верно! Ответ совпал с ожидаемым выводом.",
          )
        : t(
            "Try tracing this input again. ",
            "Ещё раз разбери входные данные. ",
          ) + p.check[ru ? 1 : 0];
      if (correct) {
        v.cases[p.id] = (current + 1) % p.cases.length;
        if (current === p.cases.length - 1) {
          reply +=
            " " +
            t(
              "You completed all three test cases.",
              "Ты прошёл все три примера.",
            );
          recordWin("cf-" + p.id, 50);
        } else
          reply +=
            " " + t("The next input is ready.", "Следующий пример готов.");
        $(".judge-input").textContent = p.cases[v.cases[p.id]][0];
        edit.querySelector("h3").textContent =
          t("Test input", "Входные данные") +
          " · " +
          (v.cases[p.id] + 1) +
          "/3";
      }
    }
    history.push(
      { role: "user", text: idea, mode: v.mode },
      { role: "nox", text: reply, mode: v.mode, source },
    );
    drawHistory();
    input.value = "";
    status.textContent = "";
    if (v.audio) speakReply(reply, v.lang);
  }
  $("#voice-form").onsubmit = (e) => {
    e.preventDefault();
    submitIdea();
  };
  let finishRecording;
  async function cloudRecording() {
    if (finishRecording) { finishRecording(); finishRecording=null; return; }
    if (voiceCapture || send.disabled) return;
    stopVoice();
    const controller=new AbortController();
    voiceCapture=controller;
    const active=()=>!controller.signal.aborted && input.isConnected;
    const draft=input.value.trim();
    send.disabled=micButton.disabled=input.readOnly=true;
    let timeout;
    try {
      await NoxelCloud.requireLearner();
      if (!active()) return;
      status.textContent=t("Opening microphone…","Подключаем микрофон…");
      const clip=await NoxelCloud.startVoiceCapture(controller.signal,stop=>{
        if (!active()) return;
        finishRecording=stop;
        micButton.disabled=false;
        micButton.textContent=t("Send recording","Отправить запись");
        status.textContent=t("Recording…","Идёт запись…");
      });
      if (!active()) return;
      finishRecording=null;
      micButton.disabled=true;
      status.textContent=t("Nox is listening to your idea…","Нокс разбирает твою идею…");
      timeout=setTimeout(()=>controller.abort("timeout"),85000);
      const messages=history.filter(m=>m.mode==="idea").slice(-7)
        .map(m=>({role:m.role==="user"?"user":"assistant",content:m.text}));
      const result=await NoxelCloud.voiceTurn({domain:"codeforces",problem:p.title+" · "+p[v.lang]},
        messages,v.lang,draft,v.audio,clip,controller.signal);
      if (!active()) return;
      // Keep only the most recent audio response; the conversation retains its text.
      for(const msg of history) delete msg.audio;
      history.push({role:"user",text:[draft,result.transcript].filter(Boolean).join(" ").slice(0,3000),mode:"idea"},
        {role:"nox",text:result.reply,mode:"idea",source:"Nox · OpenAI",audio:result.audio});
      drawHistory();
      input.value="";
      status.textContent="";
      if (v.audio) {
        const audio=$("#thread audio");
        if (audio) { playback=audio; await audio.play().catch(()=>{}); }
        else speakReply(result.reply,v.lang);
      }
    } catch(error) {
      if (input.isConnected && (active() || controller.signal.reason==="timeout")) {
        if(error.message==="login_required") status.textContent=t("Sign in to use voice.","Войди, чтобы говорить с Ноксом.");
        else if(error.name==="NotAllowedError") status.textContent=t("Allow microphone access, or type your idea.","Разреши доступ к микрофону или введи идею текстом.");
        else if(["too_short","no_speech"].includes(error.message)) status.textContent=t("No speech heard. Try recording again.","Речь не распознана. Попробуй записать ещё раз.");
        else if(error.message==="quota") status.textContent=t("Daily AI limit reached.","Дневной лимит ИИ исчерпан.");
        else if (error.message === "microphone_timeout")
          status.textContent=t("The microphone did not start. Check its permission and try again.", "Микрофон не включился. Проверь разрешение и попробуй ещё раз.");
        else if (error.name === "NotFoundError" || error.name === "NotReadableError")
          status.textContent=t("Check that your microphone is connected and available.", "Проверь, подключён ли микрофон и свободен ли он.");
        else if (error.message === "invalid_recording")
          status.textContent=t("The recording could not be read. Please record it again.", "Не удалось прочитать запись. Запиши идею ещё раз.");
        else {
          selectVoiceMode(false);
          status.textContent=Engine
            ? t("Recording could not be sent. Press Speak to dictate again using your browser.", "Запись не отправлена. Нажми «Говорить», чтобы повторить идею через диктовку браузера.")
            : t("Recording could not be sent. You can type your idea below.", "Запись не отправлена. Идею можно ввести текстом.");
        }
      }
    } finally {
      clearTimeout(timeout);
      if(voiceCapture===controller) voiceCapture=null;
      finishRecording=null;
      if(input.isConnected && !voiceCapture) {
        send.disabled=input.readOnly=false;
        micButton.disabled=!useRecorder && !Engine;
        micButton.innerHTML=icon("mic")+t("Speak","Говорить");
      }
    }
  }
  $("#dictate").onclick = () => {
    if (v.mode === "idea" && useRecorder) { cloudRecording(); return; }
    if (recognition) {
      recognition.stop();
      return;
    }
    if (!Engine) {
      status.textContent = t(
        "Speech input is unavailable in this browser. Type your idea above.",
        "В этом браузере голосовой ввод недоступен. Напиши идею выше.",
      );
      input.focus();
      return;
    }
    stopVoice();
    const epoch = speechEpoch,
      r = (recognition = new Engine());
    r.lang = ru ? "ru-RU" : "en-US";
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      if (epoch !== speechEpoch) return;
      input.value = [input.value, e.results[e.resultIndex][0].transcript]
        .filter(Boolean)
        .join(" ");
      submitIdea();
    };
    r.onerror = (e) => {
      if (epoch === speechEpoch)
        status.textContent =
          e.error === "not-allowed"
            ? t(
                "Allow microphone access or type your idea.",
                "Разреши доступ к микрофону или введи текст.",
              )
            : t(
                "No audio captured. Try again or type your idea.",
                "Не удалось распознать речь. Попробуй ещё раз или введи текст.",
              );
    };
    r.onend = () => {
      if (recognition === r) recognition = null;
      $("#dictate").innerHTML = icon("mic") + t("Speak", "Говорить");
      if (status.textContent === t("Listening…", "Слушаю…"))
        status.textContent = "";
    };
    try {
      r.start();
      status.textContent = t("Listening…", "Слушаю…");
      $("#dictate").textContent = t("Stop", "Стоп");
    } catch {
      recognition = null;
      status.textContent = t(
        "Microphone unavailable. Type your idea.",
        "Микрофон недоступен. Введи текст.",
      );
    }
  };
}

window.addEventListener("noxel-learner",()=>{
  stopVoice();
  voiceSession=null;
  if(document.body.dataset.page==="voice" && document.querySelector("#page-content")) runVoice();
});
