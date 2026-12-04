export const avatarSlots = ['hat', 'shirt', 'glasses', 'coat', 'cape', 'booster'];

const boosters = [
  { id: 'glock-9', name: 'Glock 9', color: 'cobalt', price: 4000, multiplier: 1.25, rarity: 'Rare' },
  { id: 'mac-11', name: 'MAC-11', color: 'ultraviolet', price: 5500, multiplier: 1.5, rarity: 'Rare' },
  { id: 'ak-47', name: 'AK-47', color: 'copper', price: 7000, multiplier: 1.75, rarity: 'Legendary' },
  { id: 'minigun', name: 'Minigun', color: 'cobalt', price: 9500, multiplier: 2, rarity: 'Legendary' },
  { id: 'stealth-bomber', name: 'Stealth Bomber', color: 'ultraviolet', price: 13000, multiplier: 2.5, rarity: 'Mythic' },
  { id: 'nuclear-bomb', name: 'Nuclear Bomb', color: 'copper', price: 20000, multiplier: 3, rarity: 'Mythic' },
].map((booster) => ({ ...booster, slot: 'booster' }));

const boostersById = new Map(boosters.map((booster) => [booster.id, booster]));
export const getBooster = (id) => boostersById.get(id);

export const avatarCatalog = [
  { id: 'meta-wayfarer-glasses', slot: 'glasses', name: 'Ray-Ban Meta Wayfarer', color: 'smoke', price: 300 },
  { id: 'meta-headliner-glasses', slot: 'glasses', name: 'Ray-Ban Meta Headliner', color: 'honey', price: 360 },
  { id: 'city-trench-coat', slot: 'coat', name: 'City Trench Coat', color: 'sand', price: 220 },
  { id: 'forest-raincoat', slot: 'coat', name: 'Forest Raincoat', color: 'pine', price: 280 },
  { id: 'superman-cape', slot: 'cape', name: 'Superman-Style Cape', color: 'scarlet', price: 500 },
  { id: 'midnight-cape', slot: 'cape', name: 'Midnight Hero Cape', color: 'midnight', price: 420 },
  { id: 'sprout-cap', slot: 'hat', name: 'Sprout Cap', color: 'fern', price: 40 },
  { id: 'leaf-club-tee', slot: 'shirt', name: 'Leaf Club Tee', color: 'mint', price: 60 },
  { id: 'sunbeam-bucket', slot: 'hat', name: 'Sunbeam Bucket', color: 'sun', price: 90 },
  { id: 'tide-keeper-tee', slot: 'shirt', name: 'Tide Keeper Tee', color: 'blue', price: 110 },
  { id: 'night-sky-beanie', slot: 'hat', name: 'Night Sky Beanie', color: 'purple', price: 170 },
  { id: 'planet-patch-tee', slot: 'shirt', name: 'Planet Patch Tee', color: 'peach', price: 210 },
  { id: 'kilo-fruit-hat', slot: 'hat', name: 'Kilo Fruit Hat', color: 'iron', price: 1200, collection: 'fruit', rarity: 'Rare' },
  { id: 'rocket-fruit-hat', slot: 'hat', name: 'Rocket Fruit Hat', color: 'ember', price: 1600, collection: 'fruit', rarity: 'Rare' },
  { id: 'blizzard-fruit-hat', slot: 'hat', name: 'Blizzard Fruit Hat', color: 'frost', price: 2400, collection: 'fruit', rarity: 'Legendary' },
  { id: 'buddha-fruit-hat', slot: 'hat', name: 'Buddha Fruit Hat', color: 'gold', price: 3200, collection: 'fruit', rarity: 'Legendary' },
  { id: 'leopard-fruit-hat', slot: 'hat', name: 'Leopard Fruit Hat', color: 'amber', price: 4500, collection: 'fruit', rarity: 'Mythic' },
  { id: 'meme-fruit-hat', slot: 'hat', name: 'Meme Fruit Hat', color: 'jade', price: 6000, collection: 'fruit', rarity: 'Mythic' },
  ...boosters,
  ...[
    ['alpine', 'Alpine'],
    ['aston-martin', 'Aston Martin'],
    ['audi', 'Audi'],
    ['cadillac', 'Cadillac'],
    ['ferrari', 'Ferrari'],
    ['haas', 'Haas'],
    ['mclaren', 'McLaren'],
    ['mercedes', 'Mercedes'],
    ['racing-bulls', 'Visa Cash App Racing Bulls'],
    ['red-bull', 'Red Bull Racing'],
    ['williams', 'Williams'],
  ].map(([teamId, team]) => ({
    id: `f1-${teamId}-tee`, slot: 'shirt', name: `${team} Tee`, color: 'grid', price: 250, collection: 'f1',
  })),
];
