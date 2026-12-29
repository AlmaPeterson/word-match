// All game content. To add a word, put a picture in art/ and add it to a level.
// Each item: word (names the picture), art or color, and optionally
// label (what the left tile shows, if not the word) and yes (what to say when it is right).
// always: true means the item is in every game, not just some of them.
// A level can have a hint if "Tap or drag a word to its picture" does not fit.
// Every level needs at least 10 items (2 rounds of 5).
import { flags } from './flags.js';

const pics = (list) =>
  list.split(' ').map((id) => ({ word: id.replace('-', ' '), art: id }));
const always = (items) => items.map((item) => ({ ...item, always: true }));
const colors = (o) => Object.entries(o).map(([word, color]) => ({ word, color }));
const drawn = (kind, list) => list.split(' ').map((word) => ({ word, art: `${kind}-${word}` }));
// rhymes: 'left word': 'picture word'
const rhymes = (o) => Object.entries(o).map(([label, word]) => ({
  word, label, art: word === 'mouse' ? 'animal-mouse' : word, yes: `${label} rhymes with ${word}!`,
}));
// opposites: [picture word, its opposite, art if named differently]
const opposites = (list) => list.map(([word, label, art = word]) => ({
  word, label, art, yes: `${label} and ${word} are opposites!`,
}));
const letters = (list) => list.map(([word, art = word]) => ({
  word, art, label: word[0].toUpperCase(), yes: `${word[0].toUpperCase()} is for ${word}!`,
}));
const heroes = (list) => list.map((word) => ({
  word, art: `hero-${word.toLowerCase().replace('the ', '').replace(' ', '-')}`,
}));
// stories: [word, a few words about the story, art if named differently]
const stories = (list) => list.map(([word, about, art = word]) => ({ word, art, yes: `Yes, ${word}! ${about}` }));
const sounds = (o) => Object.entries(o).map(([art, sound]) => ({ word: art, sound, label: sound, art }));
const SOUND_HINT = 'Tap or drag a sound to its picture';

// Things a child could fairly mix up. No two from one line appear in the same round.
export const lookalikes = [
  ['hat', 'cap'],
  ['mouth', 'tooth'],
  ['purple', 'pink'],
  ['red', 'orange'],
  ['square', 'rectangle', 'diamond'],
  ['circle', 'oval'],
  ['pentagon', 'hexagon', 'octagon'],
  ['cold', 'hot'], ['sad', 'happy'], ['up', 'down'], ['old', 'young'],
  ['fast', 'slow'], ['open', 'closed'], ['full', 'empty'],
  ['hot', 'day'], ['night', 'day'], ['night', 'asleep'],
  ['rocket', 'sun'], ['web', 'sun'], ['nest', 'elephant'], ['cat', 'kangaroo'], ['van', 'cat'],
  ['hamburger', 'sandwich', 'bread'],
  ['car', 'taxi', 'police car'], ['truck', 'fire truck', 'ambulance'], ['ship', 'sailboat'],
  ['bicycle', 'motorcycle', 'scooter'],
  ['guitar', 'banjo', 'violin'],
  // A season and the things that belong to it
  ['winter', 'snowman'], ['winter', 'snowflake'], ['winter', 'mittens'],
  ['fall', 'leaf'], ['fall', 'pumpkin'], ['summer', 'beach'], ['spring', 'flower'],
];

export const levels = [
  { name: 'Short words: a', items: pics('cat hat bag pan bat map cap van ant fan') },
  { name: 'Short words: e and i', items: pics('net leg pen bed hen web gem pig pin lips') },
  { name: 'Short words: o and u', items: pics('fox box dog log sun bus cup bug hut nut') },
  flags.colorsLevel && {
    name: 'Colors',
    items: colors({
      red: '#e02424', blue: '#2563eb', yellow: '#facc15', green: '#22a447',
      purple: '#7e3fbf', orange: '#f97316', pink: '#f9a8d4', brown: '#7b4a21',
      black: '#111111', white: '#ffffff', gray: '#8b8f97',
    }),
  },
  flags.shapesLevel && {
    name: 'Shapes',
    mixColors: flags.shapeColors,
    items: drawn('shape', 'circle oval square rectangle diamond triangle star heart cross arrow moon pentagon hexagon octagon'),
  },
  flags.animalLevels && {
    name: 'Easy animals',
    items: drawn('animal', 'cat dog pig cow duck fish horse bear frog lion mouse rabbit'),
  },
  flags.countingLevel && {
    name: 'Counting',
    hint: 'Match the number to the apples',
    items: Array.from({ length: 10 }, (_, i) => ({ word: String(i + 1), art: `count-${i + 1}` })),
  },
  flags.superheroLevel && {
    name: 'Superheroes',
    items: heroes([
      'Iron Man', 'Spider-Man', 'Batman', 'Superman', 'Hulk', 'Captain America',
      'Thor', 'Wonder Woman', 'The Flash', 'Black Panther', 'Robin', 'Green Lantern',
    ]),
  },
  flags.vehiclesLevel && {
    name: 'Vehicles',
    items: [
      ...pics('car truck bus train ship bicycle motorcycle helicopter tractor ambulance fire-truck police-car taxi sailboat scooter'),
      { word: 'airplane', art: 'plane' },
    ],
  },
  flags.lettersLevel && {
    name: 'First letters',
    hint: 'What does it start with? Match the letter',
    items: letters([
      ['apple'], ['banana'], ['cat'], ['dog'], ['elephant', 'animal-elephant'], ['fish', 'animal-fish'],
      ['grapes'], ['hat'], ['ice cream', 'ice-cream'], ['kangaroo', 'animal-kangaroo'], ['lion'],
      ['moon', 'shape-moon'], ['nest'], ['octopus', 'animal-octopus'], ['pig'], ['rocket'], ['sun'],
      ['turtle', 'animal-turtle'], ['umbrella'], ['van'], ['web'], ['yo-yo'], ['zebra', 'animal-zebra'],
    ]),
  },
  flags.foodLevel && {
    name: 'Food',
    items: [...pics('pizza bread cheese egg cookie corn cake milk lemon sandwich taco pear popcorn'), { word: 'hamburger', art: 'burger' }],
  },
  flags.seasonsLevel && {
    name: 'Seasons',
    items: [
      ...always(pics('spring summer fall winter')),
      ...pics('snowman snowflake mittens leaf pumpkin beach flower umbrella kite'),
    ],
  },
  {
    name: 'My body',
    items: [
      ...pics('hand ear foot muscle eye nose tooth bone brain'),
      { word: 'mouth', art: 'lips' },
    ],
  },
  {
    name: 'Bigger words',
    items: pics('apple ice-cream rocket penguin tree queen lion koala nest banana strawberry pencil carrot'),
  },
  flags.bibleLevel && {
    name: 'Bible stories',
    items: stories([
      ['ark', 'Noah built it.'], ['rainbow', 'God keeps promises.'], ['whale', 'Think of Jonah.'],
      ['lion', 'Daniel was safe.', 'animal-lion'], ['star', 'It led the Wise Men.'],
      ['lamb', 'Jesus cares for us.', 'sheep'], ['manger', 'Jesus slept here.'],
      ['crown', 'David was a king.'], ['coat', 'It was Joseph’s.'], ['dove', 'It helped Noah.'],
      ['basket', 'Moses was hidden in one.'], ['bread', 'Jesus fed everyone.'],
      ['angel', 'Angels told about Jesus.'],
    ]),
  },
  flags.instrumentsLevel && {
    name: 'Instruments',
    items: pics('guitar piano drum trumpet violin saxophone accordion banjo flute maracas bell harp xylophone tambourine'),
  },
  flags.specialSounds && {
    name: 'Special sounds',
    hint: SOUND_HINT,
    items: sounds({
      ship: 'sh', sheep: 'sh', duck: 'ck', sock: 'ck', stop: 'st', star: 'st',
      frog: 'fr', plane: 'pl', train: 'tr', cloud: 'cl', pray: 'ay',
    }),
  },
  flags.rhymesLevel && {
    name: 'Rhymes',
    hint: 'Tap a word, then a picture that rhymes',
    items: rhymes({
      bat: 'hat', can: 'van', ten: 'pen', wet: 'net', big: 'pig', frog: 'dog', box: 'fox', hug: 'bug',
      run: 'sun', cake: 'snake', car: 'star', bee: 'tree', house: 'mouse', clock: 'sock', red: 'bed',
    }),
  },
  flags.specialSounds && {
    name: 'More special sounds',
    hint: SOUND_HINT,
    items: sounds({
      drum: 'dr', flower: 'fl', blueberry: 'bl', snake: 'sn', sleep: 'sl',
      crab: 'cr', brick: 'br', grapes: 'gr', spider: 'sp', swan: 'sw',
    }),
  },
  flags.oppositesLevel && {
    name: 'Opposites',
    hint: 'Tap a word, then its opposite',
    items: opposites([
      ['cold', 'hot', 'snowman'], ['hot', 'cold', 'fire'], ['sad', 'happy'], ['happy', 'sad'],
      ['night', 'day'], ['day', 'night'], ['up', 'down'], ['down', 'up'], ['old', 'young'], ['young', 'old'],
      ['fast', 'slow'], ['slow', 'fast', 'animal-turtle'], ['open', 'closed'], ['closed', 'open'],
      ['full', 'empty'], ['empty', 'full'], ['asleep', 'awake', 'sleep'],
    ]),
  },
  flags.animalLevels && {
    name: 'Hard animals',
    items: drawn('animal', 'elephant giraffe kangaroo crocodile octopus dolphin hedgehog squirrel gorilla zebra flamingo rhinoceros butterfly turtle'),
  },
].filter(Boolean);
