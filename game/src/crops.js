// The crop catalogue for Sunnypatch Garden: five original crops, each with its own
// growth schedule, seed price and payoff, so the player must choose between fast
// small money now and slow big money later.
export const CROPS = [
  {
    id: 'sunspud',
    name: 'Sunspud',
    blurb: 'Quick and cheerful',
    days: 2, // watered days to mature
    seedPrice: 3,
    sellPrice: 7,
    leaf: '#5da24a',
    fruit: '#e8912d',
    seedColour: '#c98f4e',
  },
  {
    id: 'embertomato',
    name: 'Ember Tomato',
    blurb: 'Steady garden staple',
    days: 3,
    seedPrice: 5,
    sellPrice: 14,
    leaf: '#4d8f3e',
    fruit: '#e23b2e',
    seedColour: '#d8c25a',
  },
  {
    id: 'goldencorn',
    name: 'Golden Corn',
    blurb: 'Tall, patient, golden',
    days: 4,
    seedPrice: 8,
    sellPrice: 22,
    leaf: '#6faf4e',
    fruit: '#f2c230',
    seedColour: '#e8d27a',
  },
  {
    id: 'cloudberry',
    name: 'Cloudberry',
    blurb: 'Two berries per pick',
    days: 5,
    seedPrice: 10,
    sellPrice: 15, // per berry, and a harvest picks two
    yield: 2,
    leaf: '#3f7d5a',
    fruit: '#7a5fd0',
    seedColour: '#9a8fd0',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    blurb: 'Slow, huge, festival star',
    days: 6,
    seedPrice: 12,
    sellPrice: 40,
    leaf: '#2f7d4a',
    fruit: '#bfe3a8',
    seedColour: '#20242e',
  },
];

/** Look a crop up by id; returns null for an unknown id. */
export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

/** Coins a harvest of this crop pays on the given day (festival doubles Moonmelon). */
export function harvestValue(crop, day, festivalDay) {
  const amount = crop.sellPrice * (crop.yield ?? 1);
  if (crop.id === 'moonmelon' && day === festivalDay) return amount * 2;
  return amount;
}
