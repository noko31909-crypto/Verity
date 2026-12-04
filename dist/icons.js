const strokes = {
  edge: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M8 4v16m8-11-3 3 3 3"/>',
  home: '<path d="m3 10 9-7 9 7v10H15v-7H9v7H3z"/>',
  book: '<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  flag: '<path d="M5 21V3c6-4 8 4 15 0v11c-7 4-9-4-15 0"/>',
  trophy:
    '<path d="M7 3h10v5q0 8-5 8T7 8V3Zm0 2H3v3q0 4 5 4m9-7h4v3q0 4-5 4m-4 4v4m-5 1h10"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2Z"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6"/>',
  bell: '<path d="M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4zm5 11h4"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  play: '<path fill="currentColor" stroke-width="1" d="M6 3.9q0-1.3 1.4-.5l13 8q1 .6 0 1.2l-13 8q-1.4.8-1.4-.6Z"/>',
  check: '<path stroke-width="3.4" d="m4 12 5 5L20 6"/>',
  flame:
    '<path fill="currentColor" stroke-width="1" d="M13 2c1 6 7 8 7 14a8 8 0 1 1-16 0c0-3 1-5 4-9 0 3 1 4 2 4 3-3 3-6 3-9Z"/>',
  target:
    '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="m11 13 7-7m-1-1 2-3 1 3 3 1-3 2h-3z"/>',
  chart: '<path stroke-width="4" d="M4 19v-5m8 5V9m8 10V3"/>',
  bolt: '<path fill="currentColor" d="m13 2-9 12h7l-1 8 10-13h-7l1-7z"/>',
  logic:
    '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5m-7 5v-5h14v5"/>',
  sigma: '<path stroke-width="2.7" d="M19 4H5l8 8-8 8h14"/>',
  chat: '<path d="M21 11a9 9 0 0 1-12 9l-6 1 1-5a9 9 0 1 1 17-5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  sound: '<path d="m3 9 4 0 5-4v14l-5-4H3zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
};
const art = {
  fire: '<svg viewBox="0 0 64 72" aria-hidden="true"><path fill="#f77737" d="M31 1c4 16 18 19 16 34 5-3 7-9 7-13 12 18 10 39-5 46-13 7-31 3-40-7C-4 44 8 26 17 17c-2 8 1 14 5 17C32 23 33 13 31 1Z"/><path fill="#ffad39" d="M29 18c2 8 13 16 12 28 6-2 10-7 11-12 10 21 0 35-18 37-18 2-28-12-24-25 1-5 4-10 7-13 0 5 3 9 6 11 6-7 8-17 6-26Z"/><path fill="#ffe77e" d="M32 37c1 10 12 14 8 22 4-1 6-5 7-7 4 13-5 19-14 19-10 0-17-6-15-14 1-4 4-9 7-12-1 5 0 9 2 10 5-7 5-13 5-18Z"/></svg>',
  gem: '<svg viewBox="0 0 32 36" aria-hidden="true"><path d="m16 1 14 16-14 18L2 17Z" fill="#b17be9"/><path d="M16 1 10 17H2Z" fill="#e5b0ff"/><path d="m16 1 6 16h8Z" fill="#c295ff"/><path d="m16 1-6 16h12Z" fill="#e9cbff"/><path d="m2 17 14 18-6-18Z" fill="#8e56d8"/><path d="M10 17h12l-6 18Z" fill="#b688fa"/><path d="m22 17 8 0-14 18Z" fill="#855ac8"/></svg>',
};
function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (strokes[name] || "") +
    "</svg>"
  );
}
function paintIcons(root = document) {
  root
    .querySelectorAll("[data-icon]")
    .forEach((n) => (n.innerHTML = icon(n.dataset.icon)));
  root
    .querySelectorAll("[data-art]")
    .forEach((n) => (n.innerHTML = art[n.dataset.art]));
}
