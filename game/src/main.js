// Boot and game loop for Sunnypatch Garden: build the garden (or stage a
// screenshot scene from ?shot=), draw it on the canvas, and redraw whenever
// input changes something. The scene is fully drawn every frame, so what the
// screenshots show is exactly what a player sees.
import { createGarden } from './garden.js';
import { wireInput } from './input.js';
import { VIEW, drawScene } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const hooks = {
  garden: shot ? stageShot(shot, seed) : createGarden(),
  pointer: { x: 0, y: 0, inside: false },
  redraw() {
    drawScene(context, hooks.garden, hooks.pointer);
  },
};

canvas.width = VIEW.width;
canvas.height = VIEW.height;
wireInput(canvas, hooks);
hooks.redraw();
