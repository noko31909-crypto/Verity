// В приложении для Android (Capacitor) системная кнопка «Назад» листает историю страниц,
// а на первой странице закрывает приложение. В браузере файл ничего не делает.
(function () {
  'use strict';
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) document.documentElement.classList.add('native');
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!App) return;
  App.addListener('backButton', function (e) {
    const player = document.getElementById('player');
    if (player && !player.hidden) { document.getElementById('close').click(); return; }
    if (e.canGoBack || history.length > 1) history.back();
    else App.exitApp();
  });
})();
