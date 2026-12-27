const icons = {
  lecture: '<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v5q6 5 12 0v-5m4-2v7"/>',
  plus: '<path d="M5 12h14M12 5v14" stroke-width="2.5"/>',
  minus: '<path d="M5 12h14" stroke-width="2.5"/>',
  vending:
    '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M7 5h7v8H7zM7 9h7m3-3v2m0 3v1M8 17h8v2H8z"/>',
  cafeteria: '<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18m12 0V3c-3 1-5 5-5 10h5"/>',
  toilet:
    '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><path d="M3 16v-5q0-2 3-2t3 2v5M5 14v7m2-7v7m8-10q3-4 6 0l1 5h-8l1-5Zm2 5v5m2-5v5M12 3v18"/>',
  medical: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  cloakroom: '<path d="M9 6a3 3 0 1 1 3 3v2L2 17v2h20v-2l-10-6"/>',
  entrance: '<path d="M10 4h10v16H10m-7-8h12m-5-5 5 5-5 5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
  route:
    '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h7a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h7"/>',
  swap: '<path d="M8 3v17m-4-4 4 4 4-4M16 21V4m-4 4 4-4 4 4"/>',
  settings:
    '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--paper)"/><circle cx="15" cy="17" r="3" fill="var(--paper)"/>',
  share: '<path d="M12 16V3m-4 4 4-4 4 4M5 13v7h14v-7"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14.5v2"/>',
  building:
    '<path d="m3 7 8-4 10 4v12l-8 3-10-4zM3 7l10 4 8-4M13 11v11M6.5 11.5l3 1.2m-3 2.6 3 1.2M16.5 12l1.5-.6m-1.5 4.4 1.5-.6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  pin: '<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  home: '<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/>',
  photo:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 17 6-6 4 4 3-3 5 5"/><circle cx="16" cy="8" r="1"/>',
  scan: '<path d="M8 3H3v5M16 3h5v5M3 16v5h5m8 0h5v-5M5 12h14M12 5v14"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
  locate:
    '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  stair: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
  stairUp: '<path d="M8 21h5v-6h5V9h3M5 17V3m-3 4 3-4 3 4"/>',
  stairDown: '<path d="M8 21h5v-6h5V9h3M5 3v14m-3-4 3 4 3-4"/>',
};
export const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.info}</svg>`;
