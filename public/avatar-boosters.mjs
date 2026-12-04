const emblems = {
  'glock-9': '<path d="M19 9h28v9H31v17H20l3-17h-4z"/><path d="M28 13h12" opacity=".55"/>',
  'mac-11': '<path d="M13 12h36v13H32l-3 11H19l3-11h-9z"/><path d="M20 17h21" opacity=".55"/>',
  'ak-47': '<path d="M5 12h36v4h15v5H37l-2 11-9 1 1-12h-7l-6 6H5z"/><path d="M14 16h19" opacity=".55"/>',
  minigun: '<path d="M19 17h34v11H19zM9 14h12v17H9zM12 31l-4 7m8-7 4 7m4-17h26m-26 4h26"/>',
  'stealth-bomber': '<path d="m30 6 26 26-18-3-8 7-8-7-18 3z"/><path d="m23 22 7-6 7 6" opacity=".55"/>',
  'nuclear-bomb': '<circle cx="30" cy="22" r="5"/><path d="M25 14a9 9 0 0 1 10 0l4-6a16 16 0 0 0-18 0zm14 8a9 9 0 0 1-5 8l3 7a16 16 0 0 0 10-15zm-18 0a9 9 0 0 0 5 8l-3 7a16 16 0 0 1-10-15z"/>',
};

export function drawBooster(id) {
  if (!Object.hasOwn(emblems, id)) return '';
  return `<g stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 3h60l8 8v44l-8 8H10l-8-8V11z" fill="#19263e" stroke="#0e1b2d" stroke-width="3"/>
    <path d="M16 9h48l8 8v32l-8 8H16l-8-8V17z" fill="#2a3c57" stroke="#607992"/>
    <path d="M15 49h7m36-32h7" stroke="#dffa9b" stroke-width="2.5"/>
    <g transform="translate(10 11)" fill="none" stroke="#f1f9ff" stroke-width="2.6">${emblems[id]}</g>
  </g>`;
}
