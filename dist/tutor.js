// A discussion belongs to a single exercise. Nothing sent to the model changes scores.
function mountTutor(container, domain, problem, hint, learner) {
  const details=document.createElement("details");
  details.className="lesson-video tutor-discussion";
  details.innerHTML='<summary>Обсудить решение с Ноксом</summary><p class="tutor-mode"></p><div class="transcript" aria-live="polite"></div><form><label>Твоя идея<textarea rows="2" maxlength="3000" required></textarea></label><button class="primary">Отправить</button></form>';
  container.append(details);
  const form=details.querySelector("form"),field=form.querySelector("textarea"),button=form.querySelector("button"),log=details.querySelector(".transcript");
  const status = details.querySelector(".tutor-mode");
  status.setAttribute("role","status");
  status.textContent = "Задай вопрос об этой задаче.";
  if (hint && !learner) {
    const help = document.createElement("details");
    const label = document.createElement("summary");
    label.textContent = "Подсказка к задаче";
    const text = document.createElement("p");
    text.textContent = hint;
    help.append(label,text);
    details.append(help);
  }
  const local = document.createElement("div");
  form.after(local);
  details.addEventListener("toggle",async () => {
    if (details.open && !await window.NoxelCloud?.discussionModel?.("ru") && local.isConnected)
      window.NoxelCloud?.offerLocalModel?.(local,"ru",() => {status.textContent="Qwen готова. Отправь свой вопрос.";});
  });
  const messages=[];
  function say(who,text){
    const p=document.createElement("p");p.textContent=who+" · "+text;log.append(p);
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const idea=field.value.trim(); if(button.disabled || !idea)return;
    const prompt={role:"user",content:idea};
    button.disabled=field.readOnly=true;
    status.textContent="Нокс обдумывает ответ…";
    try{
      const model = await window.NoxelCloud?.discussionModel?.("ru");
      if (!form.isConnected) return;
      if (!model) throw new Error("model_unavailable");
      const reply = await NoxelCloud.discussWithModel(model,{domain,problem:[problem,hint && "Пояснение к задаче (для наставника): "+hint,learner && learner()].filter(Boolean).join("\n").slice(0,3500)},[...messages.slice(-6),prompt],"ru");
      if(!form.isConnected)return;
      messages.push(prompt,{role:"assistant",content:reply});
      say("Ты",idea);say(model==="openai"?"Нокс · OpenAI":model==="qwen"?"Нокс · Qwen":"Нокс · ИИ на устройстве",reply);field.value="";status.textContent="";
    }catch(err){
      if(form.isConnected) status.textContent=err.message==="login_required"?"Войди и отправь вопрос ещё раз.":err.message==="quota"?"Дневной лимит ИИ исчерпан.":"Ответ от ИИ не получен. Вопрос остался в поле, его можно отправить ещё раз.";
    }finally{button.disabled=field.readOnly=false;}
  };
  // Экран задачи спрашивает, обсуждал ли ученик решение до ответа: такой ответ не считается самостоятельным.
  return {used:()=>messages.length>0};
}
