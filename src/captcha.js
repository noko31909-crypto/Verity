const providers = {
  turnstile: ["turnstile", "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"],
  hcaptcha: ["hcaptcha", "https://js.hcaptcha.com/1/api.js?render=explicit"],
};

let scriptPromise;
function widgetApi(name, url) {
  if (window[name]) return Promise.resolve(window[name]);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        scriptPromise = null;
        reject(new Error("captcha_unavailable"));
      };
      const timer = setTimeout(fail, 12000);
      script.src = url;
      script.onload = () => {
        clearTimeout(timer);
        if (window[name]) resolve(window[name]);
        else fail();
      };
      script.onerror = fail;
      document.head.append(script);
    });
  }
  return scriptPromise;
}

export function hasCaptcha(config) {
  return Object.hasOwn(providers,config.captchaProvider) && Boolean(config.captchaSiteKey);
}

export async function getCaptchaToken(config) {
  const api = await widgetApi(...providers[config.captchaProvider]);
  const dialog = document.createElement("dialog");
  const title = document.createElement("h2");
  title.textContent = "Подтверди вход в Noxel";
  const widget = document.createElement("div");
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Отмена";
  dialog.setAttribute("aria-label",title.textContent);
  dialog.append(title,widget,close);
  document.body.append(dialog);
  let widgetId;
  try {
    dialog.showModal();
    return await new Promise((resolve,reject) => {
      const cancel = () => reject(new Error("captcha_cancelled"));
      close.onclick = cancel;
      dialog.oncancel = cancel;
      widgetId = api.render(widget,{
        sitekey:config.captchaSiteKey,
        callback:resolve,
        "expired-callback":cancel,
        "error-callback":() => reject(new Error("captcha_unavailable")),
      });
    });
  } finally {
    try { if (widgetId != null) api.remove(widgetId); }
    finally { dialog.remove(); }
  }
}
