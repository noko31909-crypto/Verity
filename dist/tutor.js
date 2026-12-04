// A discussion belongs to a single exercise. Nothing sent to the model changes scores.
function mountTutor(container, domain, problem, hint) {
  const details=document.createElement("details");
  details.className="lesson-video tutor-discussion";
  details.innerHTML='<summary>Обсудить решение с Ноксом</summary><p class="tutor-mode"></p><div class="transcript" aria-live="polite"></div><form><label>Твоя идея<textarea rows="2" maxlength="3000" required></textarea></label><button class="primary">Отправить</button></form>';
  container.append(details);
  const form=details.querySelector("form"),field=form.querySelector("textarea"),button=form.querySelector("button"),log=details.querySelector(".transcript");
  const online=window.NoxelCloud?.configured;
  details.querySelector(".tutor-mode").textContent=online?"Разбор с OpenAI. Ноксу передаются условие и сообщения этого обсуждения.":"Доступна локальная подсказка. Для диалога с OpenAI требуется подключение.";
  if(!online) {
    form.remove();
    const p=document.createElement("p");p.textContent=hint;log.append(p);
    return;
  }
  const messages=[];
  function say(who,text){
    const p=document.createElement("p");p.textContent=who+" · "+text;log.append(p);
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const idea=field.value.trim(); if(button.disabled || !idea)return;
    const prompt={role:"user",content:idea};
    button.disabled=true;
    try{
      const reply=await NoxelCloud.discuss({domain,problem},[...messages,prompt],"ru");
      if(!form.isConnected)return;
      messages.push(prompt,{role:"assistant",content:reply});
      say("Ты",idea);say("Нокс · OpenAI",reply);field.value="";
    }catch(err){
      if(form.isConnected)say(err.message==="login_required"?"Войди и отправь вопрос ещё раз":err.message==="quota"?"Дневной лимит ИИ исчерпан":"ИИ недоступен","Локальная подсказка: "+hint);
    }finally{button.disabled=false;}
  };
}
