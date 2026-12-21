const fireColorsPalette = [
  [7, 7, 7],
  [31, 7, 7],
  [47, 15, 7],
  [71, 15, 7],
  [87, 23, 7],
  [103, 31, 7],
  [119, 31, 7],
  [143, 39, 7],
  [159, 47, 7],
  [175, 63, 7],
  [191, 71, 7],
  [199, 71, 7],
  [223, 79, 7],
  [223, 87, 7],
  [223, 87, 7],
  [215, 95, 7],
  [215, 95, 7],
  [215, 103, 15],
  [207, 111, 15],
  [207, 119, 15],
  [207, 127, 15],
  [207, 135, 23],
  [199, 135, 23],
  [199, 143, 23],
  [199, 151, 31],
  [191, 159, 31],
  [191, 159, 31],
  [191, 167, 39],
  [191, 167, 39],
  [191, 175, 47],
  [183, 175, 47],
  [183, 183, 47],
  [183, 183, 55],
  [207, 207, 111],
  [223, 223, 159],
  [239, 239, 199],
  [255, 255, 255]
];

const fgPalette = fireColorsPalette.map(
  ([r, g, b]) => `\x1b[38;2;${r};${g};${b}m`
);
const bgPalette = fireColorsPalette.map(
  ([r, g, b]) => `\x1b[48;2;${r};${g};${b}m`
);

const createFireDataStructure = ({ x, y }) =>
  Array.from({ length: x * y }, () => 0);

const getFireResolution = () => ({
  x: process.stdout.columns || 80,
  y: (process.stdout.rows || 24) * 2
});

const setFireSource = (fire, size, level = 36) => {
  for (let x = fire.length - size.x; x < fire.length; x++) {
    fire[x] = level;
  }
};

const calculateFirePropagation = (fire, size) => {
  for (let y = 0; y < size.y - 1; y++) {
    for (let x = 0; x < size.x; x++) {
      const decay = Math.floor(Math.random() * 3);
      const pixelIndex = y * size.x + x;
      const targetIndex = pixelIndex - decay;

      if (targetIndex >= 0) {
        const newIntensity = fire[pixelIndex + size.x] - decay;
        fire[targetIndex] = newIntensity >= 0 ? newIntensity : 0;
      }
    }
  }
};

const renderFire = (fire, size) => {
  let output = "\x1b[H";

  for (let y = 0; y < size.y; y += 2) {
    for (let x = 0; x < size.x; x++) {
      const top = fire[y * size.x + x];
      const bottom = fire[(y + 1) * size.x + x];

      if (top > 0 && bottom > 0) {
        output += (fgPalette[top] || fgPalette[0]) + (bgPalette[bottom] || bgPalette[0]) + "▀";
      } else if (top > 0) {
        output += "\x1b[49m" + (fgPalette[top] || fgPalette[0]) + "▀";
      } else if (bottom > 0) {
        output += "\x1b[49m" + (fgPalette[bottom] || fgPalette[0]) + "▄";
      } else {
        output += "\x1b[0m ";
      }
    }

    if (y < size.y - 2) {
      output += "\x1b[0m\n";
    }
  }

  process.stdout.write(output + "\x1b[0m");
};

const setFire = () => {
  let size = getFireResolution();
  let fire = createFireDataStructure(size);

  setFireSource(fire, size);
  process.stdout.write("\x1b[?25l\x1b[2J");

  process.stdout.on("resize", () => {
    size = getFireResolution();
    fire = createFireDataStructure(size);
    setFireSource(fire, size);
    process.stdout.write("\x1b[2J");
  });

  const interval = setInterval(() => {
    calculateFirePropagation(fire, size);
    renderFire(fire, size);
  }, 50);

  const cleanup = () => {
    clearInterval(interval);
    process.stdout.write("\x1b[0m\x1b[?25h\n");
    process.exit(0);
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
};

setFire();
