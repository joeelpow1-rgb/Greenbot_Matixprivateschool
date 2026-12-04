import { avatarCatalog, avatarSlots, getBooster } from './avatar-catalog.mjs';
import { drawCape, drawCapeClasps, drawCoat, drawGlasses } from './avatar-accessories.mjs';
import { drawBooster } from './avatar-boosters.mjs';
import { fruitHats } from './avatar-fruit-hats.mjs';
import { f1Shirts } from './avatar-f1-shirts.mjs';

const ink = '#193f36';
const leaf = '<path d="M-9 8Q-14-9 11-12Q13 7-5 9M-9 11 4-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
const star = '<path d="M0-11 3-3 11 0 3 3 0 11-3 3-11 0-3-3Z" fill="currentColor"/>';

const shirts = {
  starter: ['#277f61', '#8ac49d', ''],
  'leaf-club-tee': ['#a5dfa5', '#428b64', `<g color="#225d45">${leaf}</g>`],
  'tide-keeper-tee': ['#71b9df', '#3176a2', '<path d="M-13 0Q-8-6-3 0T7 0Q11-4 15-2M-13 7Q-8 1-3 7T7 7Q11 3 15 5" fill="none" stroke="#164b68" stroke-width="2.6" stroke-linecap="round"/>'],
  'planet-patch-tee': ['#f2a47c', '#ad584e', `<circle r="15" fill="#ffe5ad" stroke="#a55246" stroke-width="2"/><g color="#9b4948" transform="scale(.8)">${star}</g>`],
};

const hats = {
  'sprout-cap': `<path d="M76 74Q79 38 113 37Q146 36 154 70L147 80 80 82Z" fill="#39965b"/><path d="M115 40Q102 56 105 75" fill="none" stroke="#256d50"/><path d="M133 73Q164 67 177 79Q183 88 163 91Q145 93 113 81Z" fill="#b6dd76"/><g transform="translate(129 57) scale(.62)" color="#f5ffd8" stroke="none">${leaf}</g>`,
  'sunbeam-bucket': `<path d="M84 66 91 39Q114 26 141 39L150 66 169 83Q171 97 117 95 65 101 65 86Z" fill="#ffd474"/><path d="M84 66Q114 56 150 66L157 74Q120 66 75 77Z" fill="#eea846"/><path d="M75 86Q116 76 161 86" fill="none" stroke="#b47b3c"/>`,
  'night-sky-beanie': `<circle cx="116" cy="32" r="12" fill="#d5bdff"/><path d="M77 78 80 64Q85 37 116 38 148 37 154 65L158 81Z" fill="#8170bc"/><rect x="73" y="69" width="88" height="23" rx="10" fill="#b19be9"/><path d="M87 77V84M98 76V84M136 76V84M147 77V84" fill="none" stroke="#6a529f"/><g transform="translate(117 80) scale(.72)" color="#fff0a9" stroke="none">${star}</g>`,
};

function drawHat(id) {
  return `<g stroke="${ink}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${hats[id] ?? fruitHats[id] ?? ''}</g>`;
}

function drawShirt(id) {
  const [fill, trim, mark] = shirts[id] ?? f1Shirts[id] ?? shirts.starter;
  return `<g stroke="${ink}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M95 148Q86 149 78 156L67 177 81 190 91 183 91 200Q117 207 143 200L143 183 153 190 167 177 156 156Q148 149 139 148Z" fill="${fill}"/>
    <path d="M105 148Q117 161 129 148M73 172 84 181M150 181 161 172" stroke="${trim}" fill="none"/>
    <g transform="translate(117 177)" stroke="none">${mark}</g>
  </g>`;
}

const swatches = {
  hat: [drawHat, '50 16 140 90'],
  shirt: [drawShirt, '56 139 122 72'],
  glasses: [drawGlasses, '68 89 98 43'],
  coat: [drawCoat, '56 139 122 78'],
  cape: [drawCape, '40 142 174 94'],
  booster: [drawBooster, '0 0 80 66'],
};

function drawAvatar({ hat, shirt, glasses, coat, cape, booster }) {
  return `<svg viewBox="0 12 234 232" aria-hidden="true">
    <ellipse cx="117" cy="222" rx="67" ry="11" fill="#235445" opacity=".16"/>
    ${drawCape(cape)}
    <g stroke="${ink}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M105 195 102 213H81Q79 202 89 198L95 193M130 195 133 213H154Q156 202 146 198L140 193" fill="#45926c"/>
      <path d="M79 169 65 181Q60 193 69 195 76 196 83 185L94 175M155 169 169 181Q174 193 165 195 158 196 151 185L140 175" fill="#91c880"/>
      <path d="M110 139H124V158H110Z" fill="#77ad6d"/>
      ${hat ? '' : '<path d="M116 76Q120 58 116 45" fill="none"/><path d="M117 51Q97 53 93 34 113 28 117 51Q117 31 135 30 138 48 117 51Z" fill="#b9dd78"/>'}
    </g>
    ${drawShirt(shirt)}
    ${drawCoat(coat)}
    ${drawCapeClasps(cape)}
    <g stroke="${ink}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">
      <rect x="60" y="101" width="114" height="26" rx="11" fill="#79b779"/>
      <rect x="70" y="72" width="94" height="76" rx="32" fill="#a9d794"/>
      <rect x="81" y="87" width="72" height="48" rx="20" fill="#f7f4cb"/>
      <path d="M97 109V113M137 109V113M111 116Q117 123 123 116" fill="none" stroke-width="4"/>
      <path d="M90 119H95M139 119H144" stroke="#ed9a79"/>
    </g>
    ${drawGlasses(glasses)}
    ${drawHat(hat)}
    ${booster ? `<g transform="translate(170 104) scale(.68)">${drawBooster(booster)}</g>` : ''}
  </svg>`;
}

export function createAvatarShop({ getPoints, getWasteHistory, onWalletChange, onHistorySync, playSound, getAccountId, syncProgress }) {
  const section = document.getElementById('view-shop');
  const grid = document.getElementById('shop-grid');
  const notice = document.getElementById('shop-status');
  const retry = document.getElementById('shop-retry');
  const avatar = document.getElementById('shop-avatar');
  const clearPreview = document.getElementById('shop-clear-preview');
  const fruitFeature = document.getElementById('shop-fruit-feature');
  const browseFruit = document.getElementById('shop-browse-fruit');
  const boosterFeature = document.getElementById('shop-booster-feature');
  const browseBoosters = document.getElementById('shop-browse-boosters');
  const boostStatus = document.getElementById('shop-boost-status');
  const filters = [...section.querySelectorAll('[data-shop-filter]')];
  const catalog = new Map(avatarCatalog.map((item) => [item.id, item]));
  const number = new Intl.NumberFormat('en');
  let profile = null;
  let filter = 'all';
  let preview = null;
  let pending = false;
  let syncQueued = false;
  let unavailable = false;
  let message = '';
  let lastLook;
  let ready = false;

  const isOpen = () => !section.classList.contains('hidden');
  const earned = () => Math.min(1_000_000_000, Math.max(getPoints(), profile?.earnedPoints ?? 0));
  const balance = () => earned() - (profile?.spentPoints ?? 0);
  const owns = (item) => profile?.ownedItems.includes(item.id) ?? false;
  const activeBooster = () => getBooster(profile?.ownedItems.includes(profile.booster) ? profile.booster : undefined);

  const cards = avatarCatalog.map((item) => {
    const card = document.createElement('article');
    const [drawItem, viewBox] = swatches[item.slot];
    const booster = getBooster(item.id);
    const tryLabel = booster ? 'Preview' : 'Try on';
    card.className = 'outfit-card';
    card.innerHTML = `
      <div class="outfit-swatch" data-color="${item.color}"><svg viewBox="${viewBox}" aria-hidden="true">${drawItem(item.id)}</svg><span></span></div>
      <div class="outfit-card-body">
        <div class="outfit-card-meta"><span${item.rarity ? ` data-rarity="${item.rarity}"` : ''}>${item.rarity ?? item.slot}</span><span>✦ ${number.format(item.price)} pts</span></div>
        <h3>${item.name}</h3>
        ${booster ? `<p class="outfit-card-boost"><strong>${booster.multiplier}×</strong> Eco Points</p>` : ''}
        <div class="outfit-card-actions"><button type="button" class="outfit-action"></button><button type="button" class="outfit-try" aria-pressed="false">${tryLabel}</button></div>
      </div>`;
    const action = card.querySelector('.outfit-action');
    const tryOn = card.querySelector('.outfit-try');
    const badge = card.querySelector('.outfit-swatch span');
    tryOn.setAttribute('aria-label', `${tryLabel} ${item.name}`);
    tryOn.addEventListener('click', () => {
      preview = preview === item ? null : item;
      playSound('pop');
      render();
      if (preview) avatar.parentElement.scrollIntoView({ block: 'nearest' });
    });
    action.addEventListener('click', () => {
      if (profile?.[item.slot] === item.id) run('remove', item);
      else run(owns(item) ? 'equip' : 'buy', item);
    });
    grid.append(card);
    return { item, card, action, tryOn, badge };
  });

  function setFilter(value) {
    filter = value;
    filters.forEach((button) => button.setAttribute('aria-pressed', button.dataset.shopFilter === filter));
    render();
  }

  function render() {
    const worn = Object.fromEntries(avatarSlots.map((slot) => [slot, preview?.slot === slot ? preview.id : profile?.[slot]]));
    const look = Object.values(worn).join('/');
    if (look !== lastLook) {
      const outfit = Object.values(worn).map((id) => catalog.get(id)?.name).filter(Boolean).join(' + ') || 'Starter look';
      avatar.innerHTML = drawAvatar(worn);
      avatar.setAttribute('aria-label', `GreenBot avatar: ${outfit}`);
      document.getElementById('shop-avatar-caption').textContent = outfit;
      lastLook = look;
    }
    document.getElementById('shop-stage-label').textContent = !preview ? 'YOUR AVATAR'
      : preview.slot === 'booster' ? 'PREVIEWING BOOSTER' : 'TRYING IT ON';
    clearPreview.hidden = !preview;
    document.getElementById('shop-balance').textContent = profile ? number.format(balance()) : '—';
    const booster = activeBooster();
    boostStatus.dataset.active = Boolean(booster);
    boostStatus.textContent = booster ? `${booster.multiplier}× active · ${booster.name}` : '1× · No booster equipped';
    notice.textContent = message || (pending && !profile ? 'Connecting to your closet…' : '');
    retry.hidden = !unavailable || pending;
    fruitFeature.hidden = filter !== 'all' && filter !== 'fruit';
    browseFruit.hidden = filter === 'fruit';
    boosterFeature.hidden = filter !== 'all' && filter !== 'booster';
    browseBoosters.hidden = filter === 'booster';

    for (const { item, card, action, tryOn, badge } of cards) {
      const owned = owns(item);
      const equipped = profile?.[item.slot] === item.id;
      const short = item.price - balance();
      card.hidden = !(filter === 'all' || filter === item.slot || filter === item.collection || (filter === 'owned' && owned));
      badge.textContent = equipped ? 'Equipped' : owned ? 'Owned' : '';
      badge.hidden = !owned;
      action.textContent = !profile ? (unavailable ? 'Unavailable' : 'Checking…')
        : equipped ? 'Remove' : owned ? 'Equip' : short > 0 ? `Need ${number.format(short)} more` : 'Unlock';
      action.setAttribute('aria-label', !profile || (!owned && short > 0) ? action.textContent
        : equipped ? `Remove ${item.name}` : owned ? `Equip ${item.name}` : `Unlock ${item.name} for ${number.format(item.price)} Eco Points`);
      action.disabled = pending || unavailable || !profile || (!owned && short > 0);
      tryOn.setAttribute('aria-pressed', preview === item);
    }
    document.getElementById('shop-empty').hidden = filter !== 'owned' || !profile || profile.ownedItems.length > 0;
  }

  async function run(action, item) {
    if (!ready) return;
    if (pending) {
      if (action === 'sync') syncQueued = true;
      return;
    }
    pending = true;
    if (item || unavailable) message = '';
    render();
    const accountId = getAccountId();
    const checkingHistory = !accountId && ['sync', 'restore'].includes(action);
    try {
      if (accountId && action === 'buy' && !await syncProgress()) throw new Error();
      const requestProfile = () => fetch('/api/avatar-shop', {
        headers: {
          ...(action !== 'restore' && { 'Content-Type': 'application/json' }),
          ...(accountId && { 'X-Mr-Green-Account': accountId }),
        },
        ...(action !== 'restore' && {
          method: 'POST',
          body: JSON.stringify({
            action, itemId: item?.id, slot: item?.slot, earnedPoints: earned(),
            ...(checkingHistory && { wasteHistory: getWasteHistory() }),
          }),
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const response = !accountId && action === 'sync' && navigator.locks
        ? await navigator.locks.request('mr-green-avatar-sync', requestProfile)
        : await requestProfile();
      const data = await response.json();
      if ('profile' in data) {
        profile = data.profile;
        onWalletChange(profile);
      }
      if (!response.ok) {
        unavailable = response.status !== 409 || !profile;
        message = data.error || 'The shop couldn’t save that change. Try again.';
      } else {
        unavailable = false;
        if (item) {
          if (preview?.slot === item.slot) preview = null;
          message = data.alreadyOwned ? `${item.name} is already in your closet.`
            : action === 'buy' ? `${item.name} unlocked and equipped! −${number.format(item.price)} Eco Points.`
            : action === 'equip' ? `${item.name} equipped.` : `${item.name} removed from your avatar.`;
          playSound(action === 'buy' && !data.alreadyOwned ? 'success' : 'pop');
        }
      }
    } catch {
      unavailable = true;
      message = 'The shop couldn’t connect. Try reconnecting.';
    } finally {
      pending = false;
      render();
      if (syncQueued) {
        syncQueued = false;
        run('sync');
      }
      if (checkingHistory) onHistorySync(unavailable);
    }
  }

  filters.forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.shopFilter)));
  browseFruit.addEventListener('click', () => {
    setFilter('fruit');
    filters.find((button) => button.dataset.shopFilter === 'fruit').focus();
  });
  browseBoosters.addEventListener('click', () => {
    setFilter('booster');
    filters.find((button) => button.dataset.shopFilter === 'booster').focus();
  });
  document.getElementById('shop-browse').addEventListener('click', () => {
    setFilter('all');
    filters[0].focus();
  });
  retry.addEventListener('click', () => run('sync'));
  clearPreview.addEventListener('click', () => {
    const card = cards.find(({ item }) => item === preview);
    preview = null;
    render();
    if (card && !card.card.hidden) card.tryOn.focus();
    else filters.find((button) => button.dataset.shopFilter === filter)?.focus();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') run(isOpen() ? 'sync' : 'restore');
  });
  window.addEventListener('online', () => {
    if (!getAccountId() && getWasteHistory().length) run('sync');
  });
  render();

  return {
    activeBooster,
    balance,
    open: () => run('sync'),
    syncHistory: () => run('sync'),
    start(savedProfile) {
      ready = true;
      if (savedProfile) {
        profile = savedProfile;
        onWalletChange(profile);
        render();
      } else run(isOpen() || getWasteHistory().length ? 'sync' : 'restore');
    },
    refresh: render,
    pointsEarned: () => {
      if (getAccountId()) render();
      else if (profile || isOpen()) run('sync');
    },
  };
}
