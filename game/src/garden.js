// The garden's state and rules: plots, soil, the watering can's tank, seeds and
// harvests, the 14-day season calendar with its weather, and the day cycle.
// Nothing here touches the canvas or the DOM; render.js draws this state.
import { CROPS, cropById, harvestValue } from './crops.js';
import { makeRng, rollWeather } from './rng.js';

export const SEASON_DAYS = 14;
export const FESTIVAL_DAY = 14;
export const FESTIVAL_CROP = 'moonmelon';
export const GOAL_COINS = 120;
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const TANK_MAX = 8;
export const START_COINS = 24;
export const COMPOST_PRICE = 4;

export const TOOL_TROWEL = 'trowel';
export const TOOL_CAN = 'can';
export const TOOL_BASKET = 'basket';
export const TOOL_COMPOST = 'compost';

/** A fresh garden: 12 plots, a full can, starter seeds and coins. */
export function createGarden(seed) {
  const rng = makeRng(seed ?? ((Date.now() % 2147483647) + 1));
  const plots = [];
  for (let index = 0; index < PLOT_COLS * PLOT_ROWS; index += 1) {
    plots.push({ crop: null, growth: 0, watered: false, dryDays: 0, wilted: false, fertility: 3 });
  }
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    harvest[crop.id] = 0;
  }
  seeds.sunspud = 3;
  seeds.embertomato = 2;
  const weatherByDay = [];
  for (let day = 1; day <= SEASON_DAYS; day += 1) weatherByDay.push(null);
  const garden = {
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    spent: 0,
    tank: TANK_MAX,
    seeds,
    harvest,
    harvests: 0,
    plots,
    weather: rollWeather(rng),
    weatherByDay,
    tool: TOOL_TROWEL,
    selectedSeed: 'sunspud',
    message: 'Welcome to Sunnypatch! Plant a seed, water it, harvest it.',
    log: [],
    seasonDone: false,
    freePlay: false,
    stars: 0,
  };
  garden.weatherByDay[0] = garden.weather;
  return garden;
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 mature. */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.days) return 3;
  if (plot.growth === 0) return 0;
  if (plot.growth === 1) return 1;
  return 2;
}

/** A plot is ready to pick when its crop is mature. */
export function plotReady(plot) {
  return plot.crop !== null && plotStage(plot) === 3;
}

function note(garden, text) {
  garden.message = text;
  garden.log.push(`Day ${garden.day}: ${text}`);
  if (garden.log.length > 40) garden.log.shift();
}

/** Plant the selected seed on an empty plot. Returns true when it worked. */
export function plantSeed(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  if (plot.crop) {
    note(garden, 'That bed is already planted.');
    return false;
  }
  if (plot.fertility <= 0) {
    note(garden, 'This soil is spent — add compost first (tool 4).');
    return false;
  }
  const crop = cropById(garden.selectedSeed);
  if (!crop) return false;
  if (garden.seeds[crop.id] <= 0) {
    note(garden, `No ${crop.name} seeds left — buy more in the seed shop.`);
    return false;
  }
  garden.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.fertility -= 1;
  note(garden, `Planted ${crop.name} — water it so it can grow.`);
  return true;
}

/** Water a planted plot from the can. Returns true when water was poured. */
export function waterPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plot.crop) {
    note(garden, 'Nothing to water there — plant a seed first.');
    return false;
  }
  if (plot.watered) {
    note(garden, 'Already watered today.');
    return false;
  }
  if (garden.tank <= 0) {
    note(garden, 'The can is empty — refill at the pond (R).');
    return false;
  }
  garden.tank -= 1;
  plot.watered = true;
  if (plot.wilted) {
    plot.wilted = false;
    plot.dryDays = 0;
    note(garden, 'Watered a wilted plant back to life!');
  } else {
    note(garden, `Watered the ${cropById(plot.crop).name} (${garden.tank}/${TANK_MAX} left).`);
  }
  return true;
}

/** Pick a mature crop into the harvest basket and sell it. Returns coins earned. */
export function harvestPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plot.crop) {
    note(garden, 'Nothing to harvest there.');
    return 0;
  }
  if (!plotReady(plot)) {
    note(garden, `The ${cropById(plot.crop).name} is not ripe yet.`);
    return 0;
  }
  const crop = cropById(plot.crop);
  const value = harvestValue(crop, garden.day, FESTIVAL_DAY);
  const count = crop.yield ?? 1;
  garden.harvest[crop.id] += count;
  garden.harvests += count;
  garden.coins += value;
  garden.earned += value;
  const festival = crop.id === FESTIVAL_CROP && garden.day === FESTIVAL_DAY;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  note(
    garden,
    festival
      ? `Festival harvest! ${crop.name} sold for ${value} coins (double)!`
      : `Harvested ${crop.name} ×${count} — sold for ${value} coins.`,
  );
  return value;
}

/** Spread compost on a plot to restore one point of soil fertility. */
export function compostPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  if (plot.fertility >= 3) {
    note(garden, 'This soil is already rich.');
    return false;
  }
  if (garden.coins < COMPOST_PRICE) {
    note(garden, `Compost costs ${COMPOST_PRICE} coins.`);
    return false;
  }
  garden.coins -= COMPOST_PRICE;
  garden.spent += COMPOST_PRICE;
  plot.fertility += 1;
  note(garden, `Composted a bed — soil is richer now.`);
  return true;
}

/** Buy one seed of a crop from the seed shop. */
export function buySeed(garden, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (garden.seeds[cropId] >= 9) {
    note(garden, `Seed pouch full for ${crop.name}.`);
    return false;
  }
  if (garden.coins < crop.seedPrice) {
    note(garden, `A ${crop.name} seed costs ${crop.seedPrice} coins.`);
    return false;
  }
  garden.coins -= crop.seedPrice;
  garden.spent += crop.seedPrice;
  garden.seeds[cropId] += 1;
  garden.selectedSeed = cropId;
  note(garden, `Bought a ${crop.name} seed (${crop.seedPrice} coins).`);
  return true;
}

/** Fill the watering can at the pond. */
export function refillCan(garden) {
  if (garden.tank >= TANK_MAX) {
    note(garden, 'The can is already full.');
    return false;
  }
  garden.tank = TANK_MAX;
  note(garden, 'Refilled the watering can at the pond.');
  return true;
}

/** End the day: watered crops grow, dry ones wilt, rain waters everything. */
export function endDay(garden) {
  const rained = garden.weather === 'rain';
  let grew = 0;
  let wilted = 0;
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    const watered = plot.watered || rained;
    if (watered) {
      plot.growth += 1;
      plot.dryDays = 0;
      grew += 1;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2 && !plot.wilted) {
        plot.wilted = true;
        wilted += 1;
      }
    }
    plot.watered = false;
  }
  if (rained) garden.tank = Math.min(TANK_MAX, garden.tank + 2);
  garden.day += 1;
  if (garden.day > SEASON_DAYS) {
    garden.seasonDone = true;
    garden.stars = garden.earned >= 150 ? 3 : garden.earned >= GOAL_COINS ? 2 : garden.earned >= 80 ? 1 : 0;
    note(
      garden,
      garden.stars > 0
        ? `Season complete! You earned ${garden.earned} coins — ${garden.stars} star${garden.stars > 1 ? 's' : ''}!`
        : `Season over — ${garden.earned} coins earned. Try again for the ${GOAL_COINS}-coin goal!`,
    );
    return;
  }
  garden.weather = rollWeather(garden.rng);
  garden.weatherByDay[garden.day - 1] = garden.weather;
  const rainNote = garden.weather === 'rain' ? ' Rain is coming — free water for every bed!' : '';
  const festivalNote =
    garden.day === FESTIVAL_DAY ? ' Today is the Moonmelon Festival — Moonmelons sell double!' : '';
  note(
    garden,
    `Day ${garden.day} begins.${grew > 0 ? ` ${grew} crop${grew > 1 ? 's' : ''} grew overnight.` : ''}${wilted > 0 ? ` ${wilted} plant${wilted > 1 ? 's' : ''} wilted from thirst!` : ''}${rainNote}${festivalNote}`,
  );
}

/** Apply the tool in hand to a plot. Returns true when something happened. */
export function applyTool(garden, index) {
  if (garden.tool === TOOL_TROWEL) return plantSeed(garden, index);
  if (garden.tool === TOOL_CAN) return waterPlot(garden, index);
  if (garden.tool === TOOL_BASKET) return harvestPlot(garden, index) > 0;
  if (garden.tool === TOOL_COMPOST) return compostPlot(garden, index);
  return false;
}
