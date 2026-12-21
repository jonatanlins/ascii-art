#!/usr/bin/env node
import { createAsciicastWriter } from '../../../shared/asciicast.mjs';
import { hashSeed } from '../src/core/prng.mjs';
import { createNoise } from '../src/core/noise.mjs';
import { Framebuffer } from '../src/engine/framebuffer.mjs';
import { renderWaterBackdrop } from '../src/engine/lighting.mjs';
import { Presenter } from '../src/engine/presenter.mjs';
import { BiomeDirector } from '../src/world/biomes.mjs';
import { UnderwaterCamera } from '../src/world/camera.mjs';
import { renderTerrain } from '../src/world/terrain.mjs';
import { FloraSystem } from '../src/world/flora.mjs';
import { ParticleSystem } from '../src/world/particles.mjs';
import { Ecosystem } from '../src/creatures/ecosystem.mjs';

const outPath = process.argv[2] || '/tmp/cli-ocean-demo.cast';
const cols = 136;
const rows = 34;
const fps = 24;
const dt = 1 / fps;
const totalFrames = 384; // 16.0 seconds at 24 FPS

const seed = hashSeed(42);
const noise = createNoise(seed);
const biomeDirector = new BiomeDirector(seed, 'reef');
const camera = new UnderwaterCamera(seed);
const flora = new FloraSystem(seed, noise);
const particles = new ParticleSystem(seed);
const ecosystem = new Ecosystem(seed, biomeDirector, noise);
const fb = new Framebuffer(cols, rows);
const presenter = new Presenter(cols, rows);
presenter.setMode('halfblock');

// Prime initial simulation frame so frame 0 has full ocean & creatures
let biome = biomeDirector.update(0.016);
camera.update(0.016, biome, noise, null);
flora.ensurePopulated(camera, biome);
particles.update(0.016, camera, flora.props);
ecosystem.update(0.016, camera, biome, 0.016);

const writer = createAsciicastWriter(outPath, { cols, rows });
writer.writeFrame(0.0, '\x1b[?25l\x1b[2J\x1b[H');

let simTime = 0.016;

function steerNextBiome(targetId) {
  const seq = biomeDirector.sequence;
  const nextIdx = (biomeDirector.biomeIndex + 1) % seq.length;
  const targetIdx = seq.indexOf(targetId);
  if (targetIdx >= 0 && targetIdx !== biomeDirector.biomeIndex) {
    const tmp = seq[nextIdx];
    seq[nextIdx] = seq[targetIdx];
    seq[targetIdx] = tmp;
  }
  biomeDirector.nextBiome();
}

for (let frame = 0; frame < totalFrames; frame++) {
  const tSec = Number((frame / fps).toFixed(4));

  // Choreography across 16s:
  //   0.0s -  4.2s: Coral Cathedral (halfblock)
  //   4.2s -  8.5s: Smooth biome transition (halfblock)
  //   8.5s - 12.0s: Purist Dark-BG ASCII mode
  //  12.0s - 16.0s: Back to Half-Block + Bioluminescent Abyss
  if (frame === 100) {
    if (biomeDirector.sequence[(biomeDirector.biomeIndex + 1) % 4] === 'abyss') {
      steerNextBiome('kelp');
    } else {
      biomeDirector.nextBiome();
    }
  } else if (frame === 204) {
    presenter.cycleMode(); // -> purist
  } else if (frame === 288) {
    presenter.cycleMode(); // -> halfblock
    steerNextBiome('abyss');
  }

  simTime += dt;
  biome = biomeDirector.update(dt);
  const gaze = ecosystem.getHeroGazeTarget(camera);
  camera.update(dt, biome, noise, gaze);
  ecosystem.update(dt, camera, biome, simTime);
  particles.update(dt, camera, flora.props);

  renderWaterBackdrop(fb, camera, biome, noise, simTime);
  renderTerrain(fb, camera, biome, noise, simTime);
  flora.render(fb, camera, biome, simTime);
  ecosystem.render(fb, camera, biome, simTime);
  particles.render(fb, camera, biome, simTime);

  const rawAnsi = presenter.present(fb);
  writer.writeFrame(tSec, rawAnsi);
}

writer.writeFrame(totalFrames / fps, '\x1b[0m\x1b[?25h');
await writer.close();

console.log(`Recorded ${totalFrames} frames (${(totalFrames / fps).toFixed(1)}s @ ${fps} FPS, ${cols}x${rows}) -> ${outPath}`);
