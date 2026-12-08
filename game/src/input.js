// Keyboard + mouse input. WASD/arrows move, Space passes/shoots,
// Shift sprints (costs stamina), Tab switches controlled player,
// M toggles sound, Enter starts/restarts, click aims a pass/shot.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    actionPressed: false,
    switchPressed: false,
    startPressed: false,
    aimX: null, aimY: null,
    keys: new Set(),
  };
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { input.actionPressed = true; e.preventDefault(); }
    if (e.code === 'Tab') { input.switchPressed = true; e.preventDefault(); }
    if (e.code === 'Enter') { input.startPressed = true; }
    const dir = keyMap[e.code];
    if (dir) { input[dir] = true; e.preventDefault(); }
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const dir = keyMap[e.code];
    if (dir) input[dir] = false;
    input.keys.delete(e.code);
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.aimX = (e.clientX - rect.left) * scaleX;
    input.aimY = (e.clientY - rect.top) * scaleY;
    input.actionPressed = true;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
  });
  return input;
}
