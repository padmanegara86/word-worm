// Word Worm — the word list and the picking rules.
// Every word is a common English word, grouped by length so the game can
// hand out longer words as the player levels up. Nothing here is copied
// from any other game: the tiers are my own curation for this worm.

export const WORD_TIERS = {
  3: [
    'ANT', 'APE', 'BAT', 'BEE', 'BED', 'BOX', 'BUS', 'CAT', 'COW', 'CUP',
    'DOG', 'EGG', 'EYE', 'FAN', 'FOX', 'HAT', 'HEN', 'ICE', 'INK', 'JAM',
    'KEY', 'LIP', 'MAP', 'NET', 'OWL', 'PEN', 'PIE', 'PIG', 'RAT', 'RED',
    'SEA', 'SKY', 'SUN', 'TEA', 'TOE', 'TOP', 'WEB', 'ZIP',
  ],
  4: [
    'BALL', 'BEAR', 'BIRD', 'BOAT', 'BOOK', 'CAKE', 'CORN', 'DESK', 'DOOR',
    'DUCK', 'FISH', 'FROG', 'GAME', 'GOAT', 'KITE', 'LAMP', 'LEAF', 'LION',
    'MILK', 'MOON', 'PEAR', 'PLUM', 'RAIN', 'RICE', 'ROAD', 'ROCK', 'ROOF',
    'SAND', 'SHIP', 'SNOW', 'SONG', 'SOUP', 'STAR', 'TREE', 'WALL', 'WIND',
    'WOLF', 'WORM', 'BEAN', 'KIWI',
  ],
  5: [
    'APPLE', 'BERRY', 'BREAD', 'EAGLE', 'GRAPE', 'HONEY', 'HORSE', 'LEMON',
    'MANGO', 'MOUSE', 'OCEAN', 'PASTA', 'PEACH', 'PIZZA', 'RIVER', 'SHARK',
    'SNAKE', 'SUGAR', 'TIGER', 'WHALE', 'ZEBRA', 'CLOUD', 'DANCE', 'DREAM',
    'FLAME', 'GHOST', 'HEART', 'LIGHT', 'MAGIC', 'MUSIC', 'NIGHT', 'PIANO',
    'QUEEN', 'ROBOT', 'STORM', 'TABLE', 'TRAIN', 'WATER', 'WHEEL', 'WORLD',
    'BEACH', 'CHAIR', 'COAST', 'EARTH', 'FIELD', 'GLASS', 'HOUSE', 'JELLY',
    'KOALA',
  ],
  6: [
    'BANANA', 'BUTTER', 'CARROT', 'CHEESE', 'MONKEY', 'ORANGE', 'PLANET',
    'POTATO', 'RABBIT', 'SPIDER', 'TOMATO', 'TURTLE', 'BRIDGE', 'CASTLE',
    'CIRCLE', 'DRAGON', 'ENGINE', 'FLOWER', 'GARDEN', 'GUITAR', 'HAMMER',
    'ISLAND', 'JUNGLE', 'LADDER', 'MARKET', 'NATURE', 'PENCIL', 'POCKET',
    'ROCKET', 'SCHOOL', 'SECRET', 'SILVER', 'SISTER', 'SOCKET', 'SPRING',
    'SQUARE', 'STREET', 'SUMMER',
  ],
  7: [
    'DOLPHIN', 'GIRAFFE', 'JUPITER', 'LEOPARD', 'OCTOPUS', 'PENGUIN',
    'SEAGULL', 'BUFFALO', 'OSTRICH', 'VOLCANO', 'BALLOON', 'CAPTAIN',
    'DIAMOND', 'FREEDOM', 'GORILLA', 'HARBOUR', 'ICEBERG', 'JACKPOT',
    'KETCHUP', 'LIBRARY', 'NETWORK', 'ORCHARD', 'PICTURE',
    'RAINBOW', 'SUNRISE', 'THUNDER', 'UNICORN', 'VILLAGE',
  ],
  8: [
    'ELEPHANT', 'KANGAROO', 'HEDGEHOG', 'FIREWORK', 'MOUNTAIN', 'SUNSHINE',
    'FOOTBALL', 'SANDWICH', 'BIRTHDAY', 'BACKPACK', 'BASEBALL', 'BATHROOM',
    'CHAMPION', 'DINOSAUR', 'KEYBOARD', 'NOTEBOOK', 'RAINCOAT', 'TREASURE',
    'WARDROBE', 'STARFISH', 'SEAHORSE',
  ],
};

/** How many words the list holds in total, across every tier. */
export function countWords() {
  let total = 0;
  for (const tier of Object.values(WORD_TIERS)) total += tier.length;
  return total;
}

/** Word length for a level: 3 letters at level 1, one more each level, capped at 8. */
export function wordLengthForLevel(level) {
  return Math.min(3 + Math.max(0, level - 1), 8);
}

/**
 * A small deterministic random source (mulberry32), so a screenshot seed
 * always deals the same words and the same tile positions.
 */
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one word of `length` letters, avoiding the words in `recent`. */
export function pickWord(length, random, recent) {
  const tier = WORD_TIERS[length] || WORD_TIERS[8];
  const fresh = tier.filter((word) => !recent.includes(word));
  const pool = fresh.length > 0 ? fresh : tier;
  return pool[Math.floor(random() * pool.length)];
}

/** A random capital letter that is not `avoid`. */
export function randomLetter(random, avoid) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let letter = letters[Math.floor(random() * letters.length)];
  while (letter === avoid) letter = letters[Math.floor(random() * letters.length)];
  return letter;
}
