// Облегчённый режим для телефонов и слабых устройств: класс .lite на <html> и флаг window.__AQ_LITE.
// Его читают стили (выключают размытия и лишние анимации) и 3D-карта (плотность пикселей, сглаживание, тени).
(function () {
  'use strict';
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var memory = navigator.deviceMemory || 8;
  var cores = navigator.hardwareConcurrency || 8;
  var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  var lite = coarse || memory <= 4 || cores <= 4 || native;
  window.__AQ_LITE = lite;
  if (lite) document.documentElement.classList.add('lite');
})();
