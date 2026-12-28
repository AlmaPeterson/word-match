// All game content. To add a word, put a picture in art/ and add it to a level.
// Each item: word, what the tile shows (defaults to the word), and a picture or color.
// Every level needs at least 10 items (2 rounds of 5).
import { flags } from './flags.js';

const pics = (list) =>
  list.split(' ').map((id) => ({ word: id.replace('-', ' '), art: id }));
const colors = (o) => Object.entries(o).map(([word, color]) => ({ word, color }));
const drawn = (kind, list) => list.split(' ').map((word) => ({ word, art: `${kind}-${word}` }));
const sounds = (o) => Object.entries(o).map(([art, sound]) => ({ word: art, sound, art }));

// Things a child could fairly mix up. No two from one line appear in the same round.
export const lookalikes = [
  ['hat', 'cap'],
  ['mouth', 'tooth'],
  ['purple', 'pink'],
  ['red', 'orange'],
  ['square', 'rectangle', 'diamond'],
  ['circle', 'oval'],
  ['pentagon', 'hexagon', 'octagon'],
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
    items: drawn('shape', 'circle oval square rectangle diamond triangle star heart cross arrow moon pentagon hexagon octagon'),
  },
  flags.animalLevels && {
    name: 'Easy animals',
    items: drawn('animal', 'cat dog pig cow duck fish horse bear frog lion mouse rabbit'),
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
  flags.specialSounds && {
    name: 'Special sounds',
    items: sounds({
      ship: 'sh', sheep: 'sh', duck: 'ck', sock: 'ck', stop: 'st', star: 'st',
      frog: 'fr', plane: 'pl', train: 'tr', cloud: 'cl', pray: 'ay',
    }),
  },
  flags.specialSounds && {
    name: 'More special sounds',
    items: sounds({
      drum: 'dr', flower: 'fl', blueberry: 'bl', snake: 'sn', sleep: 'sl',
      crab: 'cr', brick: 'br', grapes: 'gr', spider: 'sp', swan: 'sw',
    }),
  },
  flags.animalLevels && {
    name: 'Hard animals',
    items: drawn('animal', 'elephant giraffe kangaroo crocodile octopus dolphin hedgehog squirrel gorilla zebra flamingo rhinoceros butterfly turtle'),
  },
].filter(Boolean);
