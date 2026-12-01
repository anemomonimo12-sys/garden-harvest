// Mouse and keyboard input for Sunnypatch Garden: clicks on beds, tools, the
// seed shop, the pond and the End Day button, plus keyboard play (arrows move a
// cursor over the beds, Enter acts, E ends the day). It calls back into the
// garden rules and the sound module, and owns no game state of its own.
import {
  TOOL_BASKET,
  TOOL_CAN,
  TOOL_COMPOST,
  TOOL_TROWEL,
  applyTool,
  buySeed,
  createGarden,
  endDay,
  refillCan,
} from './garden.js';
import { hitAt } from './render.js';
import {
  ensureAudio,
  playCoin,
  playDayEnd,
  playError,
  playHarvest,
  playPlant,
  playWater,
  startMusic,
  toggleMute,
} from './audio.js';

const TOOL_KEYS = { 1: TOOL_TROWEL, 2: TOOL_CAN, 3: TOOL_BASKET, 4: TOOL_COMPOST };

/**
 * Wire input up. `hooks` supplies the live garden, the pointer the renderer
 * draws, and callbacks the main loop uses to redraw and to play the right
 * sound for what just happened.
 */
export function wireInput(canvas, hooks) {
  const pointer = { x: 0, y: 0, inside: false };
  hooks.pointer = pointer;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function actOnPlot(garden, index) {
    const before = garden.coins;
    const ok = applyTool(garden, index);
    if (!ok) {
      playError();
    } else if (garden.tool === TOOL_TROWEL) playPlant();
    else if (garden.tool === TOOL_CAN) playWater();
    else if (garden.tool === TOOL_BASKET) {
      playHarvest();
      if (garden.coins > before) playCoin();
    }
    hooks.redraw();
  }

  function clickAt(x, y) {
    ensureAudio();
    startMusic();
    const garden = hooks.garden;
    const hit = hitAt(x, y, garden);
    if (!hit) return;
    if (hit.kind === 'overlayKeep') {
      garden.freePlay = true;
      hooks.redraw();
      return;
    }
    if (hit.kind === 'overlayNew') {
      hooks.garden = createGarden();
      hooks.garden.message = 'A new season begins — fresh beds, fresh chances.';
      hooks.redraw();
      return;
    }
    if (hit.kind === 'plot') {
      garden.cursorIndex = hit.index;
      actOnPlot(garden, hit.index);
      return;
    }
    if (hit.kind === 'tool') {
      garden.tool = hit.tool;
      hooks.redraw();
      return;
    }
    if (hit.kind === 'seed') {
      garden.selectedSeed = hit.cropId;
      garden.tool = TOOL_TROWEL;
      hooks.redraw();
      return;
    }
    if (hit.kind === 'buy') {
      if (buySeed(garden, hit.cropId)) playCoin();
      else playError();
      hooks.redraw();
      return;
    }
    if (hit.kind === 'pond') {
      if (refillCan(garden)) playWater();
      else playError();
      hooks.redraw();
      return;
    }
    if (hit.kind === 'endDay') {
      endDay(garden);
      playDayEnd();
      hooks.redraw();
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
    hooks.redraw();
  });
  canvas.addEventListener('mouseleave', () => {
    pointer.inside = false;
    hooks.redraw();
  });
  canvas.addEventListener('click', (event) => {
    const point = canvasPoint(event);
    clickAt(point.x, point.y);
  });

  window.addEventListener('keydown', (event) => {
    const garden = hooks.garden;
    if (event.key === 'm' || event.key === 'M') {
      ensureAudio();
      toggleMute();
      hooks.redraw();
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      garden.message = 'Plant with the trowel, water with the can, pick ripe crops with the basket. Rain waters free. Day 14 is the Moonmelon Festival!';
      hooks.redraw();
      return;
    }
    if (garden.seasonDone && !garden.freePlay) return;
    if (TOOL_KEYS[event.key]) {
      garden.tool = TOOL_KEYS[event.key];
      hooks.redraw();
      return;
    }
    if (event.key === 'e' || event.key === 'E') {
      ensureAudio();
      endDay(garden);
      playDayEnd();
      hooks.redraw();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      ensureAudio();
      if (refillCan(garden)) playWater();
      else playError();
      hooks.redraw();
      return;
    }
    const cursor = garden.cursorIndex ?? 0;
    let next = cursor;
    if (event.key === 'ArrowLeft') next = cursor % 4 === 0 ? cursor : cursor - 1;
    else if (event.key === 'ArrowRight') next = cursor % 4 === 3 ? cursor : cursor + 1;
    else if (event.key === 'ArrowUp') next = cursor < 4 ? cursor : cursor - 4;
    else if (event.key === 'ArrowDown') next = cursor >= 8 ? cursor : cursor + 4;
    else if (event.key === 'Enter' || event.key === ' ') {
      ensureAudio();
      startMusic();
      garden.cursorIndex = cursor;
      actOnPlot(garden, cursor);
      event.preventDefault();
      return;
    } else return;
    garden.cursorIndex = next;
    event.preventDefault();
    hooks.redraw();
  });
}
