/**
 * Maps shared terminal key events to CLI Ocean interactive actions.
 */
export function createOceanKeyHandler(handlers) {
  return (key) => {
    switch (key.name) {
      case 'ctrl+c':
      case 'escape':
      case 'q':
      case 'Q':
        handlers.onQuit?.();
        return;
      case 'up':
        handlers.onLook?.(0, 0.08, 0);
        return;
      case 'down':
        handlers.onLook?.(0, -0.08, 0);
        return;
      case 'right':
        handlers.onLook?.(0.09, 0, 0);
        return;
      case 'left':
        handlers.onLook?.(-0.09, 0, 0);
        return;
      case 'space':
        handlers.onTogglePause?.();
        return;
    }

    switch (key.ch) {
      case 'm':
      case 'M':
        handlers.onCycleMode?.();
        break;
      case 'r':
      case 'R':
        handlers.onReseed?.();
        break;
      case 'b':
      case 'B':
        handlers.onNextBiome?.();
        break;
      case 'h':
      case 'H':
      case '?':
        handlers.onToggleHud?.();
        break;
      case '+':
      case '=':
        handlers.onSpeedDelta?.(0.2);
        break;
      case '-':
      case '_':
        handlers.onSpeedDelta?.(-0.2);
        break;
      case 'w':
      case 'W':
        handlers.onLook?.(0, 0.07, 0);
        break;
      case 's':
      case 'S':
        handlers.onLook?.(0, -0.07, 0);
        break;
      case 'a':
      case 'A':
        handlers.onLook?.(-0.08, 0, -0.45);
        break;
      case 'd':
      case 'D':
        handlers.onLook?.(0.08, 0, 0.45);
        break;
    }
  };
}
