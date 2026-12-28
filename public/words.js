// All game content. To add a word, put a picture in art/ and add it to a level.
// Each item: word, what the tile shows (defaults to the word), and a picture or color.
// Every level needs at least 10 items (2 rounds of 5).
import { flags } from './flags.js';

const pics = (list) =>
  list.split(' ').map((id) => ({ word: id.replace('-', ' '), art: id }));
const colors = (o) => Object.entries(o).map(([word, color]) => ({ word, color }));
const sounds = (o) => Object.entries(o).map(([art, sound]) => ({ word: art, sound, art }));

// Pairs a child could fairly mix up. They never appear in the same round.
export const lookalikes = [
  ['hat', 'cap'],
  ['mouth', 'tooth'],
  ['purple', 'pink'],
  ['red', 'orange'],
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
].filter(Boolean);
