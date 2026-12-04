const stripes = {
  diagonal: 'M-24 11 14-14H24V-7L-14 17H-24Z',
  center: 'M-11-16H11V18H-11ZM-16-16H-14V18H-16ZM14-16H16V18H14Z',
  chest: 'M-24-13H24V-7H-24ZM-24 8H24V13H-24Z',
  sides: 'M-24-16H-16L-19 17H-24ZM16-16H24V17H19Z',
};

function raceLivery(body, trim, stripe, cut, code, patch, lettering) {
  return [body, trim, `<path d="${stripes[cut]}" fill="${stripe}"/>
    <rect x="-15" y="-8" width="30" height="16" rx="3" fill="${patch}" stroke="${trim}" stroke-width="1"/>
    <text x="0" y="4" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="900" font-style="italic" fill="${lettering}">${code}</text>
    <path d="M-6 11H-3V14H-6ZM0 11H3V14H0ZM-3 14H0V17H-3ZM3 14H6V17H3Z" fill="${trim}"/>`];
}

export const f1Shirts = {
  'f1-alpine-tee': raceLivery('#244ea0', '#fd97c1', '#ed75a9', 'sides', 'ALP', '#f5f1ff', '#23335c'),
  'f1-aston-martin-tee': raceLivery('#126552', '#d9e879', '#9cb956', 'chest', 'AM', '#113e35', '#f5fad8'),
  'f1-audi-tee': raceLivery('#adb4bb', '#fff6ec', '#bd293d', 'diagonal', 'AUD', '#292e37', '#fff6ec'),
  'f1-cadillac-tee': raceLivery('#272b34', '#d7bf84', '#eee8df', 'sides', 'CAD', '#eee8df', '#282b32'),
  'f1-ferrari-tee': raceLivery('#c62535', '#ffdc72', '#f3e8d8', 'chest', 'FER', '#fbd579', '#602429'),
  'f1-haas-tee': raceLivery('#eeece6', '#c43d48', '#3c424b', 'diagonal', 'HAS', '#f4eee5', '#892b38'),
  'f1-mclaren-tee': raceLivery('#f6852f', '#343534', '#454752', 'sides', 'MCL', '#30323a', '#ffe5bb'),
  'f1-mercedes-tee': raceLivery('#242c34', '#6ee4d6', '#91a0a9', 'diagonal', 'MER', '#26363d', '#c1f7ed'),
  'f1-racing-bulls-tee': raceLivery('#f1efe8', '#335cc1', '#5f84dc', 'center', 'VCARB', '#1d3a80', '#fff9ed'),
  'f1-red-bull-tee': raceLivery('#2c365c', '#ffc960', '#df4951', 'diagonal', 'RBR', '#ffc960', '#232b49'),
  'f1-williams-tee': raceLivery('#284b82', '#90daf6', '#4189d4', 'center', 'WIL', '#172f5c', '#e0f6fd'),
};
