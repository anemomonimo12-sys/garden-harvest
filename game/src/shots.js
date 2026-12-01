// Screenshot scenes for Sunnypatch Garden (?shot=cover|planting|harvest|festival).
// Each scene plays the real garden rules forward from a fresh garden with a
// fixed seed — planting, watering and ending days through the same functions a
// player uses — so every screenshot is a real render of the game's own code
// in a state a short game really reaches.
import {
  createGarden,
  endDay,
  plantSeed,
  refillCan,
  waterPlot,
} from './garden.js';

function plantRow(garden, cropId, indexes) {
  garden.selectedSeed = cropId;
  garden.tool = 'trowel';
  for (const index of indexes) plantSeed(garden, index);
}

function waterAll(garden, indexes) {
  garden.tool = 'can';
  for (const index of indexes) {
    if (garden.tank <= 0) refillCan(garden);
    waterPlot(garden, index);
  }
}

/** Water every planted bed, then end the day — repeated `days` times. */
function tendDays(garden, days, indexes) {
  for (let i = 0; i < days; i += 1) {
    waterAll(garden, indexes);
    endDay(garden);
  }
}

/** Stage `name` on a fresh garden and return the garden to draw. */
export function stageShot(name, seed) {
  const garden = createGarden(seed ?? 7);
  garden.cursorIndex = null;
  // The scenes are staged gardens, not fresh ones: stock the seed pouch and
  // the purse so the scripted planting can use the real rules.
  for (const cropId of Object.keys(garden.seeds)) garden.seeds[cropId] = 9;
  garden.coins = 200;
  if (name === 'planting') {
    plantRow(garden, 'sunspud', [0, 1]);
    plantRow(garden, 'embertomato', [4]);
    garden.selectedSeed = 'embertomato';
    garden.tool = 'trowel';
    garden.message = 'Day 1: plant your first seeds, then water them in.';
    garden.cursorIndex = 5;
    return garden;
  }
  if (name === 'harvest') {
    plantRow(garden, 'sunspud', [0, 1]);
    plantRow(garden, 'embertomato', [2, 4]);
    plantRow(garden, 'goldencorn', [5, 6]);
    tendDays(garden, 4, [0, 1, 2, 4, 5, 6]);
    plantRow(garden, 'moonmelon', [8]);
    tendDays(garden, 2, [0, 1, 2, 4, 5, 6, 8]);
    plantRow(garden, 'cloudberry', [10]);
    garden.tool = 'basket';
    garden.message = 'Day 7: ripe crops glow gold — pick them with the basket!';
    garden.cursorIndex = 0;
    return garden;
  }
  if (name === 'festival') {
    plantRow(garden, 'moonmelon', [0, 1, 2, 3]);
    tendDays(garden, 6, [0, 1, 2, 3]);
    plantRow(garden, 'goldencorn', [4, 5]);
    plantRow(garden, 'cloudberry', [6, 7]);
    tendDays(garden, 5, [0, 1, 2, 3, 4, 5, 6, 7]);
    plantRow(garden, 'sunspud', [8, 9]);
    tendDays(garden, 2, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    plantRow(garden, 'embertomato', [10]);
    garden.tool = 'can';
    garden.message = 'Day 14 — the Moonmelon Festival! Moonmelons sell double today!';
    garden.cursorIndex = 1;
    return garden;
  }
  // Cover: a busy mid-season garden — crops at every stage, can in hand.
  plantRow(garden, 'sunspud', [0, 1]);
  plantRow(garden, 'embertomato', [2, 4]);
  tendDays(garden, 2, [0, 1, 2, 4]);
  plantRow(garden, 'goldencorn', [5, 6]);
  plantRow(garden, 'cloudberry', [9, 10]);
  tendDays(garden, 2, [0, 1, 2, 4, 5, 6, 9, 10]);
  plantRow(garden, 'moonmelon', [8]);
  tendDays(garden, 1, [0, 1, 2, 4, 5, 6, 8, 9, 10]);
  garden.tool = 'can';
  garden.message = 'Day 6: water the beds, watch them grow, and mind the festival on Day 14.';
  garden.cursorIndex = 5;
  return garden;
}
