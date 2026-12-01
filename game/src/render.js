// All canvas drawing for Sunnypatch Garden: the beds and their crops at every
// growth stage, the watering can in hand, the seed and harvest inventory, the
// season calendar, and the tool belt. Layout constants live here so input.js can
// hit-test the same rectangles the renderer draws.
import { CROPS, cropById } from './crops.js';
import {
  FESTIVAL_CROP,
  FESTIVAL_DAY,
  GOAL_COINS,
  PLOT_COLS,
  PLOT_ROWS,
  SEASON_DAYS,
  TANK_MAX,
  TOOL_BASKET,
  TOOL_CAN,
  TOOL_COMPOST,
  TOOL_TROWEL,
  plotReady,
  plotStage,
} from './garden.js';

export const VIEW = { width: 980, height: 640 };
const PLOT_X = 24;
const PLOT_Y = 112;
const PLOT_W = 126;
const PLOT_H = 116;
const PLOT_GAP = 8;
const SIDE_X = 568;
const SIDE_W = 388;
const POND = { x: 24, y: 488, w: 300, h: 66 };
const END_DAY = { x: SIDE_X, y: 586, w: SIDE_W, h: 40 };
const TOOLS = [
  { id: TOOL_TROWEL, label: 'Trowel', key: '1', hint: 'plant' },
  { id: TOOL_CAN, label: 'Watering Can', key: '2', hint: 'water' },
  { id: TOOL_BASKET, label: 'Harvest Basket', key: '3', hint: 'pick' },
  { id: TOOL_COMPOST, label: 'Compost', key: '4', hint: 'feed soil' },
];
const TOOL_Y = 112;
const TOOL_H = 46;
const SHOP_Y = 288;
const SHOP_ROW_H = 44;

/** Rectangle of plot `index` in the beds grid. */
export function plotRect(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: PLOT_X + col * (PLOT_W + PLOT_GAP),
    y: PLOT_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function toolRect(slot) {
  const col = slot % 2;
  const row = Math.floor(slot / 2);
  return { x: SIDE_X + col * (SIDE_W / 2 + 6), y: TOOL_Y + row * (TOOL_H + 8), w: SIDE_W / 2 - 6, h: TOOL_H };
}

function shopRowRect(slot) {
  return { x: SIDE_X, y: SHOP_Y + slot * (SHOP_ROW_H + 4), w: SIDE_W, h: SHOP_ROW_H };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/**
 * What lives at canvas point (x, y): a plot, a tool, a seed row or its buy
 * button, the pond, the End Day button, or an overlay button. Null elsewhere.
 */
export function hitAt(x, y, garden) {
  if (garden.seasonDone && !garden.freePlay) {
    const keep = { x: 340, y: 420, w: 140, h: 44 };
    const again = { x: 500, y: 420, w: 140, h: 44 };
    if (inside(keep, x, y)) return { kind: 'overlayKeep' };
    if (inside(again, x, y)) return { kind: 'overlayNew' };
    return null;
  }
  for (let index = 0; index < garden.plots.length; index += 1) {
    if (inside(plotRect(index), x, y)) return { kind: 'plot', index };
  }
  for (let slot = 0; slot < TOOLS.length; slot += 1) {
    if (inside(toolRect(slot), x, y)) return { kind: 'tool', tool: TOOLS[slot].id };
  }
  for (let slot = 0; slot < CROPS.length; slot += 1) {
    const row = shopRowRect(slot);
    const buy = { x: row.x + row.w - 44, y: row.y + 6, w: 36, h: 32 };
    if (inside(buy, x, y)) return { kind: 'buy', cropId: CROPS[slot].id };
    if (inside(row, x, y)) return { kind: 'seed', cropId: CROPS[slot].id };
  }
  if (inside(POND, x, y)) return { kind: 'pond' };
  if (inside(END_DAY, x, y)) return { kind: 'endDay' };
  return null;
}

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSun(ctx, cx, cy, r) {
  ctx.fillStyle = '#f7b500';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f7b500';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
    ctx.lineTo(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7));
    ctx.stroke();
  }
}

function drawCloud(ctx, cx, cy, scale, colour) {
  ctx.fillStyle = colour ?? '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 10 * scale, cy + 2 * scale, 8 * scale, 0, Math.PI * 2);
  ctx.arc(cx, cy - 4 * scale, 10 * scale, 0, Math.PI * 2);
  ctx.arc(cx + 10 * scale, cy + 2 * scale, 8 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeather(ctx, kind, cx, cy) {
  if (kind === 'sun') drawSun(ctx, cx, cy, 8);
  else if (kind === 'rain') {
    drawCloud(ctx, cx, cy - 3, 0.9, '#dfe9f2');
    ctx.fillStyle = '#3a90d9';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawCloud(ctx, cx, cy, 1, '#ffffff');
    drawCloud(ctx, cx + 4, cy + 5, 0.7, '#eef3f7');
  }
}

function drawCoin(ctx, cx, cy, r) {
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#8a6508';
  ctx.font = `bold ${Math.round(r)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', cx, cy + 1);
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -14, -8, 26, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-14, 6, 26, 4);
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.quadraticCurveTo(-26, -14, -20, -20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(26, -12);
  ctx.stroke();
  ctx.fillStyle = '#7fb8e8';
  ctx.beginPath();
  ctx.arc(27, -13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at a growth stage, drawn at (x, y) on the soil. */
function drawPlant(ctx, crop, stage, x, y, wilted) {
  const leaf = wilted ? '#8a7a3a' : crop.leaf;
  const fruit = wilted ? '#9a6a4a' : crop.fruit;
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.seedColour;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(dx, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, -14, -12, -18);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -14, 12, -18);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-12, -18, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(12, -18, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const droop = wilted ? 10 : 0;
  if (crop.id === 'goldencorn') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, stage === 2 ? -34 : -52);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(side * 18, -26 - droop, side * 26, -14 - droop);
      ctx.stroke();
    }
    if (stage === 3) {
      ctx.fillStyle = fruit;
      for (const dx of [-9, 9]) {
        ctx.beginPath();
        ctx.ellipse(dx, -26, 5, 10, dx < 0 ? -0.3 : 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.id === 'moonmelon') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-16, -12, -26, -6 - droop);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(16, -14, 26, -8 - droop);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-14, -14, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(14, -16, 9, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 2) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(0, -8, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (stage === 3) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(0, -10, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7fae62';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-4, -12, 8, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
    }
  } else if (crop.id === 'cloudberry') {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(-10, -14, 12, 0, Math.PI * 2);
    ctx.arc(10, -14, 12, 0, Math.PI * 2);
    ctx.arc(0, -24, 13, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 2) {
      ctx.fillStyle = fruit;
      for (const [dx, dy] of [[-12, -10], [10, -12], [0, -6], [-4, -22], [8, -24]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, stage === 3 ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.id === 'embertomato') {
    ctx.strokeStyle = '#4d8f3e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-4, -30 - droop * 0.4);
    ctx.moveTo(0, 0);
    ctx.lineTo(6, -26 - droop * 0.4);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-10, -18, 9, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(12, -16, 9, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 2) {
      ctx.fillStyle = fruit;
      for (const [dx, dy] of [[-10, -28], [8, -30], [0, -20]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, stage === 3 ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // sunspud: a leafy bush with orange spuds peeking out when mature.
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(-11, -12, 11, 0, Math.PI * 2);
    ctx.arc(11, -12, 11, 0, Math.PI * 2);
    ctx.arc(0, -22, 12, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 3) {
      ctx.fillStyle = fruit;
      for (const dx of [-12, 2, 12]) {
        ctx.beginPath();
        ctx.arc(dx, -2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (stage === 3 && !wilted) {
    drawStar(ctx, 20, -34, 5, '#ffe45e');
    drawStar(ctx, -22, -26, 4, '#ffe45e');
  }
  ctx.restore();
}

function drawPlot(ctx, garden, index) {
  const plot = garden.plots[index];
  const rect = plotRect(index);
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.fillStyle = '#a4713f';
  roundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(93, 58, 30, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.h / 4) * i);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 4) * i);
    ctx.stroke();
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    drawPlant(ctx, crop, plotStage(plot), rect.x + rect.w / 2, rect.y + rect.h - 26, plot.wilted);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(plot.wilted ? `${crop.name} · wilted` : crop.name, rect.x + rect.w / 2, rect.y + rect.h - 8);
    if (plot.watered) {
      ctx.fillStyle = '#3a90d9';
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 14, rect.y + 14, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Trebuchet MS, sans-serif';
      ctx.fillText('~', rect.x + rect.w - 14, rect.y + 18);
    }
  } else {
    ctx.fillStyle = 'rgba(255, 248, 231, 0.55)';
    ctx.font = '13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2 - 4);
    if (garden.tool === TOOL_TROWEL) {
      ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
      ctx.font = 'bold 12px Trebuchet MS, sans-serif';
      ctx.fillText(`${cropById(garden.selectedSeed).name}?`, rect.x + rect.w / 2, rect.y + rect.h / 2 + 14);
    }
  }
  // Soil fertility dots.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < plot.fertility ? '#7ec850' : 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(rect.x + 12 + i * 11, rect.y + rect.h - 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plotReady(plot)) {
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 10);
    ctx.stroke();
  }
}

function drawTopBar(ctx, garden) {
  ctx.fillStyle = '#3d6b2f';
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Sunnypatch Garden', 24, 36);
  drawCoin(ctx, 268, 28, 12);
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText(`${garden.coins}`, 292, 35);
  ctx.font = '15px Trebuchet MS, sans-serif';
  ctx.fillText(`Day ${garden.day} / ${SEASON_DAYS}  ·  Spring`, 380, 35);
  drawWeather(ctx, garden.weather, 540, 28);
  ctx.fillText(garden.weather === 'rain' ? 'Rainy' : garden.weather === 'cloud' ? 'Cloudy' : 'Sunny', 570, 35);
  const goalText = `Goal ${GOAL_COINS} coins · earned ${garden.earned}`;
  ctx.textAlign = 'right';
  ctx.fillText(goalText, VIEW.width - 24, 35);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, garden) {
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 24, 62, 932, 38, 8);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 1;
  ctx.stroke();
  const cellW = 64;
  const gap = 2;
  for (let day = 1; day <= SEASON_DAYS; day += 1) {
    const x = 24 + (day - 1) * (cellW + gap);
    const known = garden.weatherByDay[day - 1] !== null;
    if (day === garden.day) {
      ctx.fillStyle = '#ffe45e';
      roundRect(ctx, x, 62, cellW, 38, 8);
      ctx.fill();
    } else if (day < garden.day) {
      ctx.fillStyle = 'rgba(61, 107, 47, 0.08)';
      roundRect(ctx, x, 62, cellW, 38, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#3d2f1e';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${day}`, x + 18, 86);
    if (known) drawWeather(ctx, garden.weatherByDay[day - 1], x + 44, 80);
    else {
      ctx.fillStyle = '#b09a72';
      ctx.font = 'bold 13px Trebuchet MS, sans-serif';
      ctx.fillText('?', x + 44, 86);
    }
    if (day === FESTIVAL_DAY) drawStar(ctx, x + cellW - 8, 70, 6, '#e23b2e');
  }
  ctx.fillStyle = '#8a5a33';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
}

function drawTools(ctx, garden) {
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, SIDE_X - 8, TOOL_Y - 8, SIDE_W + 16, 2 * TOOL_H + 24, 10);
  ctx.fill();
  ctx.fillStyle = '#3d2f1e';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  for (let slot = 0; slot < TOOLS.length; slot += 1) {
    const tool = TOOLS[slot];
    const rect = toolRect(slot);
    const active = garden.tool === tool.id;
    ctx.fillStyle = active ? '#ffe45e' : '#f3e9d2';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#b8860b' : '#d9c9a3';
    ctx.lineWidth = active ? 2.5 : 1;
    ctx.stroke();
    if (tool.id === TOOL_CAN) drawWateringCan(ctx, rect.x + 24, rect.y + rect.h / 2, 0.8);
    else if (tool.id === TOOL_TROWEL) {
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rect.x + 14, rect.y + 34);
      ctx.lineTo(rect.x + 30, rect.y + 14);
      ctx.stroke();
      ctx.fillStyle = '#c0c8d0';
      ctx.beginPath();
      ctx.moveTo(rect.x + 30, rect.y + 12);
      ctx.lineTo(rect.x + 40, rect.y + 22);
      ctx.lineTo(rect.x + 33, rect.y + 29);
      ctx.closePath();
      ctx.fill();
    } else if (tool.id === TOOL_BASKET) {
      ctx.fillStyle = '#a4713f';
      ctx.beginPath();
      ctx.moveTo(rect.x + 12, rect.y + 18);
      ctx.lineTo(rect.x + 38, rect.y + 18);
      ctx.lineTo(rect.x + 34, rect.y + 36);
      ctx.lineTo(rect.x + 16, rect.y + 36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rect.x + 25, rect.y + 18, 8, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#6b4a2a';
      ctx.beginPath();
      ctx.arc(rect.x + 25, rect.y + 24, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.arc(rect.x + 21, rect.y + 20, 3, 0, Math.PI * 2);
      ctx.arc(rect.x + 29, rect.y + 20, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#3d2f1e';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText(`${tool.label}  [${tool.key}]`, rect.x + 48, rect.y + 20);
    ctx.font = '12px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#8a6a45';
    ctx.fillText(tool.hint, rect.x + 48, rect.y + 36);
  }
}

function drawTank(ctx, garden) {
  const y = 224;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, SIDE_X - 8, y, SIDE_W + 16, 40, 10);
  ctx.fill();
  drawWateringCan(ctx, SIDE_X + 18, y + 20, 0.9);
  ctx.fillStyle = '#d9eefb';
  roundRect(ctx, SIDE_X + 40, y + 10, 220, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#3a90d9';
  const fillW = Math.max(0, (220 * garden.tank) / TANK_MAX);
  if (fillW > 0) {
    roundRect(ctx, SIDE_X + 40, y + 10, fillW, 18, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#3d2f1e';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Water ${garden.tank}/${TANK_MAX}`, SIDE_X + 268, y + 24);
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#8a6a45';
  ctx.fillText('Refill at the pond (R)', SIDE_X + 40, y + 40 - 4);
}

function drawShop(ctx, garden) {
  ctx.fillStyle = '#3d2f1e';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.fillText('Seed Shop — click a row to pick it, + to buy', SIDE_X, SHOP_Y - 6);
  for (let slot = 0; slot < CROPS.length; slot += 1) {
    const crop = CROPS[slot];
    const row = shopRowRect(slot);
    const selected = garden.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff8e7';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#b8860b' : '#d9c9a3';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(row.x + 20, row.y + row.h / 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 20, row.y + row.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2f1e';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText(`${crop.name}  ·  ${crop.days}d`, row.x + 38, row.y + 18);
    ctx.font = '12px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#8a6a45';
    ctx.fillText(crop.blurb, row.x + 38, row.y + 34);
    drawCoin(ctx, row.x + 236, row.y + 14, 8);
    ctx.fillStyle = '#3d2f1e';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText(`${crop.seedPrice}`, row.x + 248, row.y + 18);
    ctx.fillStyle = crop.id === FESTIVAL_CROP ? '#e23b2e' : '#3d2f1e';
    ctx.fillText(`seeds: ${garden.seeds[crop.id]}`, row.x + 236, row.y + 34);
    ctx.fillStyle = '#3d6b2f';
    roundRect(ctx, row.x + row.w - 44, row.y + 6, 36, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', row.x + row.w - 26, row.y + 29);
    ctx.textAlign = 'left';
  }
}

function drawHarvest(ctx, garden) {
  const y = 534;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, SIDE_X - 8, y, SIDE_W + 16, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#3d2f1e';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.fillText('Harvest Basket', SIDE_X, y + 18);
  ctx.font = '13px Trebuchet MS, sans-serif';
  const parts = CROPS.filter((crop) => garden.harvest[crop.id] > 0).map(
    (crop) => `${crop.name} ${garden.harvest[crop.id]}`,
  );
  ctx.fillStyle = '#8a6a45';
  ctx.fillText(parts.length > 0 ? parts.join('  ·  ') : 'Nothing picked yet — ripe crops glow gold.', SIDE_X, y + 38);
}

function drawPond(ctx, garden) {
  ctx.fillStyle = '#7cc4e8';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5aa8d0';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2 + 6, POND.w / 2 - 18, POND.h / 2 - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5da24a';
  ctx.beginPath();
  ctx.ellipse(POND.x + 70, POND.y + 22, 16, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(POND.x + 220, POND.y + 44, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e26fa0';
  ctx.beginPath();
  ctx.arc(POND.x + 70, POND.y + 18, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2f1e';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Pond — click to refill the can (R)', POND.x + POND.w / 2, POND.y + POND.h / 2 + 4);
  ctx.textAlign = 'left';
}

function drawEndDay(ctx, garden) {
  ctx.fillStyle = '#e23b2e';
  roundRect(ctx, END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(garden.day >= SEASON_DAYS ? 'Finish the Season  [E]' : 'End Day  [E]', END_DAY.x + END_DAY.w / 2, END_DAY.y + 27);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, garden) {
  ctx.fillStyle = '#3d2f1e';
  ctx.font = '14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  let text = garden.message;
  while (text.length > 3 && ctx.measureText(text).width > 520) text = text.slice(0, -4) + '…';
  ctx.fillText(text, 24, 596);
  ctx.fillStyle = '#8a6a45';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('Keys: 1-4 tools · arrows move · Enter acts · E end day · R refill · M sound · H help', 24, 620);
}

function drawHoverLabel(ctx, garden, pointer) {
  if (!pointer || !pointer.inside) return;
  const hit = hitAt(pointer.x, pointer.y, garden);
  if (!hit || hit.kind !== 'plot') return;
  const plot = garden.plots[hit.index];
  if (!plot.crop) return;
  const crop = cropById(plot.crop);
  const stageName = ['seed', 'sprout', 'growing', 'ripe'][plotStage(plot)];
  const label = `${crop.name} · ${plot.wilted ? 'wilted — water it!' : stageName}${plot.watered ? ' · watered' : ''}`;
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  const w = ctx.measureText(label).width + 16;
  let x = Math.min(pointer.x + 14, VIEW.width - w - 8);
  let y = Math.max(pointer.y - 30, 60);
  ctx.fillStyle = 'rgba(61, 47, 30, 0.92)';
  roundRect(ctx, x, y, w, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(label, x + 8, y + 17);
}

function drawCursorCan(ctx, garden, pointer) {
  if (!pointer || !pointer.inside || garden.tool !== TOOL_CAN) return;
  drawWateringCan(ctx, pointer.x, pointer.y, 1);
  if (garden.tank > 0) {
    ctx.fillStyle = '#3a90d9';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(pointer.x + 24 + i * 6, pointer.y + 6 + i * 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSeasonOverlay(ctx, garden) {
  ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 240, 120, 500, 350, 16);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#3d2f1e';
  ctx.font = 'bold 28px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Season Complete!', 490, 170);
  for (let i = 0; i < 3; i += 1) {
    drawStar(ctx, 420 + i * 70, 210, 22, i < garden.stars ? '#f7b500' : '#d9c9a3');
  }
  ctx.font = '16px Trebuchet MS, sans-serif';
  ctx.fillText(`You earned ${garden.earned} coins in ${SEASON_DAYS} days.`, 490, 260);
  ctx.fillText(`${garden.harvests} crops harvested · ${garden.spent} coins spent on seeds and compost.`, 490, 288);
  ctx.fillText(
    garden.stars >= 2 ? 'A fine harvest — the village is fed!' : 'The garden will do better next season.',
    490,
    316,
  );
  ctx.fillStyle = '#3d6b2f';
  roundRect(ctx, 340, 420, 140, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#e23b2e';
  roundRect(ctx, 500, 420, 140, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillText('Keep tending', 410, 448);
  ctx.fillText('New season', 570, 448);
  ctx.textAlign = 'left';
}

/** Draw the whole game: background, calendar, beds, pond, sidebar and overlays. */
export function drawScene(ctx, garden, pointer) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#bfe8ff');
  sky.addColorStop(0.45, '#e8f7d8');
  sky.addColorStop(1, '#cfe8a8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSun(ctx, 920, 130, 18);
  drawCloud(ctx, 700, 130, 1.1, 'rgba(255,255,255,0.9)');
  drawCloud(ctx, 120, 90, 0.8, 'rgba(255,255,255,0.7)');
  ctx.fillStyle = '#69b844';
  ctx.fillRect(0, 104, VIEW.width, VIEW.height - 104);
  ctx.fillStyle = '#7ec850';
  for (let x = 0; x < VIEW.width; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height);
    ctx.lineTo(x + 12, VIEW.height - 14);
    ctx.lineTo(x + 24, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  drawTopBar(ctx, garden);
  drawCalendar(ctx, garden);
  for (let index = 0; index < garden.plots.length; index += 1) drawPlot(ctx, garden, index);
  drawPond(ctx, garden);
  drawTools(ctx, garden);
  drawTank(ctx, garden);
  drawShop(ctx, garden);
  drawHarvest(ctx, garden);
  drawEndDay(ctx, garden);
  drawMessage(ctx, garden);
  if (garden.cursorIndex !== null && garden.cursorIndex !== undefined) {
    const rect = plotRect(garden.cursorIndex);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 12);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawHoverLabel(ctx, garden, pointer);
  drawCursorCan(ctx, garden, pointer);
  if (garden.seasonDone && !garden.freePlay) drawSeasonOverlay(ctx, garden);
}
