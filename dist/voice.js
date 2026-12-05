const cfProblems = [
  {
    id: "4/A",
    title: "Watermelon",
    solution: ["Both pieces must weigh at least 2. A split exists exactly when w is even and at least 4. At 2 kg the answer is NO: 1 + 1 gives two odd pieces. At 8 kg the answer is YES: 2 + 6 and 4 + 4 both work.", "При 2 кг ответ НЕТ: 1 + 1 даёт нечётные части, а для двух положительных чётных нужно минимум 2 + 2 = 4 кг. При 8 кг ответ ДА: подходят 2 + 6 или 4 + 4. Общее условие: вес чётный и не меньше 4."],
    en: "Can a watermelon of weight w be split into two positive, even-weight pieces?",
    ru: "Можно ли разделить арбуз весом w на две части положительного чётного веса?",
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
    solution: ["A word with at most 10 letters stays unchanged. For a longer word of length n, keep the first letter, write n − 2, then the last letter. For localization the result is l10n.", "Слово длиной до 10 букв включительно остаётся целым. Для слова длины n > 10 результат состоит из первой буквы, числа n − 2 и последней буквы. Например, localization → l10n."],
    en: "Shorten each word longer than ten letters by keeping the first and last letters and counting the letters between them.",
    ru: "Сократи каждое слово длиннее десяти букв: оставь первую и последнюю буквы, а между ними укажи число пропущенных букв.",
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
    solution: ["Count a problem once if its three votes sum to at least 2. Both 1 1 0 and 1 1 1 add one. A row with only one or zero YES votes adds nothing.", "Задача добавляет ровно единицу к ответу, если сумма трёх голосов не меньше двух. И 1 1 0, и 1 1 1 дают по одной задаче. При нуле или одном голосе задача не засчитывается."],
    en: "Three friends give a 0 or 1 for each problem. Count how many problems at least two friends will solve confidently.",
    ru: "Для каждой задачи три друга указывают 0 или 1. Посчитай задачи, в решении которых уверены как минимум двое.",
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
// Из голосов браузера берём самый естественный для языка: Natural/Online в Edge, Google в Chrome, иначе первый на этом языке.
function pickVoice(lang) {
  const code = lang === "ru" ? "ru" : "en";
  const voices = (window.speechSynthesis.getVoices?.() || []).filter((x) => String(x.lang || "").toLowerCase().startsWith(code));
  const score = (x) =>
    (/natural|neural/i.test(x.name) ? 4 : 0) + (/google/i.test(x.name) ? 3 : 0) + (/online|premium|enhanced/i.test(x.name) ? 2 : 0) + (x.localService ? 0 : 1);
  return voices.sort((x, y) => score(y) - score(x))[0] || null;
}
try { window.speechSynthesis?.getVoices?.(); } catch {}
function speakReply(text, lang) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  window.speechSynthesis.cancel();
  const voice = pickVoice(lang);
  // Короткие фразы звучат ровнее и не обрываются: читаем ответ по предложениям, без служебных значков.
  const parts = String(text).replace(/[*_`#]+/g, "").match(/[^.!?…]+[.!?…]*/g) || [text];
  for (const part of parts.map((x) => x.trim()).filter(Boolean)) {
    const utterance = new SpeechSynthesisUtterance(part);
    utterance.lang = lang === "ru" ? "ru-RU" : "en-US";
    if (voice) utterance.voice = voice;
    utterance.rate = 1;
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
  }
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
  const examples = p.cases.map(([given,expected]) => given + " → " + expected).join("\n");
  const topic = {domain:"codeforces",id:p.id,problem:p.title + "\n" + p[v.lang] + "\n" +
    t("Verified test cases (input → output):", "Проверенные примеры (ввод → вывод):") + "\n" + examples +
    "\n" + t("Reasoning notes: ", "Разбор для наставника: ") + p.solution[ru ? 1 : 0]};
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
    '<p class="topic-progress">' +
    t("Spoken reasoning practice, not a judge: your code is not run, the answer is compared with three sample tests.", "Тренировка рассуждения вслух, а не проверяющая система: код не запускается, ответ сверяется с тремя примерами.") +
    "</p>" +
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
    (v.mode === "idea" ? '<p class="voice-explainer" aria-live="polite"></p><div id="local-model"></div>' : "") +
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
  let model = null;
  let useRecorder = false;
  const explainer = $(".voice-explainer");
  // Сервер сам говорит, умеет ли он распознавать запись: с ключом OpenRouter речь распознаёт диктовка браузера.
  let serverRecorder = true;
  async function recorderAvailable() {
    const c = window.NoxelConfig || {};
    if (!c.supabaseUrl) return true;
    try {
      const r = await fetch(c.supabaseUrl.replace(/\/$/, "") + "/functions/v1/noxel-tutor/voice-status", {
        headers: { apikey: c.publishableKey }, cache: "no-store", signal: AbortSignal.timeout(4500) });
      return !r.ok || (await r.json()).recorder !== false;
    } catch { return true; }
  }
  function selectVoiceMode(selected, recorderAllowed = true) {
    model = selected;
    useRecorder = model === "openai" && canRecord && recorderAllowed && serverRecorder;
    if (useRecorder) {
      explainer.textContent = t("Speak for up to 30 seconds, then send the recording. Nox transcribes it on the server and replies aloud.",
        "Говори до 30 секунд, затем отправь запись. Нокс распознает речь на сервере и ответит вслух.");
    } else if (model === "device" || model === "qwen") {
      explainer.textContent = t("The AI model on this device answers questions about the problem.", "На вопросы по задаче отвечает ИИ-модель на этом устройстве.");
    } else if (model === "openai") {
      explainer.textContent = t("Send your idea to discuss it with OpenAI.", "Отправь свою идею, чтобы обсудить её с OpenAI.");
    } else {
      explainer.textContent = t("AI chat is currently unavailable. You can still try a test case.", "ИИ для обсуждения сейчас недоступен. Можно перейти в «Проверить пример».");
    }
    if (model) $("#local-model").replaceChildren();
    else {
      const local = $("#local-model");
      window.NoxelCloud?.offerLocalModel?.(local,v.lang,() => selectVoiceMode("qwen"));
      if (local.childElementCount) explainer.textContent = t("OpenAI is unavailable. Start Qwen to discuss this problem on your device.",
        "OpenAI недоступен. Запусти Qwen, чтобы обсудить задачу с ИИ на этом устройстве.");
    }
    micButton.disabled = !useRecorder && !Engine;
  }
  async function checkModel() {
    const selected = await window.NoxelCloud?.discussionModel?.(v.lang) || null;
    if (selected === "openai") serverRecorder = await recorderAvailable();
    if (input.isConnected) selectVoiceMode(selected);
    return selected;
  }
  let initialCheck;
  if (explainer) {
    micButton.disabled = true;
    explainer.textContent = t("Checking AI availability…", "Проверяем доступность ИИ…");
    initialCheck = checkModel();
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
        audio.src=(msg.audio.startsWith("UklGR")?"data:audio/wav;base64,":"data:audio/mpeg;base64,")+msg.audio;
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
      send.disabled = input.readOnly = micButton.disabled = true;
      status.textContent = t("Nox is thinking…", "Нокс обдумывает ответ…");
      try {
        await initialCheck;
        const selected = model || await checkModel();
        if (!input.isConnected) return;
        micButton.disabled = true;
        if (!selected) throw new Error("model_unavailable");
        const messages = history.filter(x => x.mode === "idea").slice(-6)
          .map(x => ({role:x.role === "user" ? "user" : "assistant", content:x.text}));
        messages.push({role:"user", content:idea});
        reply = await NoxelCloud.discussWithModel(selected, topic, messages, v.lang);
        source = selected === "openai" ? "Nox · OpenAI" : selected === "qwen" ? "Nox · Qwen" : t("Nox · On-device AI","Нокс · ИИ на устройстве");
      } catch (error) {
        if (error.message !== "login_required" && error.message !== "quota") model = null;
        if (input.isConnected) status.textContent = error.message === "login_required" ? t("Sign in and send your question again.", "Войди и отправь вопрос ещё раз.")
          : error.message === "quota" ? t("Daily AI limit reached. Your question is still in the field.", "Дневной лимит ИИ исчерпан. Вопрос остался в поле ввода.")
          : error.message === "question_too_long" ? t("Shorten the question for the model on this device.", "Сократи вопрос, чтобы он поместился в память модели.")
          : t("No AI reply was received. Your question is still here to retry.", "Ответ от ИИ не получен. Вопрос остался в поле, его можно отправить ещё раз.");
        return;
      } finally {
        send.disabled = input.readOnly = false;
        if (input.isConnected) micButton.disabled = !useRecorder && !Engine;
      }
      if (!input.isConnected) return;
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
      const result=await NoxelCloud.voiceTurn(topic,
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
          selectVoiceMode(model, false);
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
