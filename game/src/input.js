// Nova Drift — keyboard + mouse input, one shared state object.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    dash: false,
    mouseX: null,
    mouseY: null,
    mouseActive: false,
    mouseAge: 99,
    pressed: new Set(),
  };

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'dash',
  };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    const action = keyMap[e.code];
    if (action) input[action] = true;
    input.pressed.add(e.code);
  }

  function onKeyUp(e) {
    const action = keyMap[e.code];
    if (action) input[action] = false;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.mouseX = (e.clientX - rect.left) * scaleX;
    input.mouseY = (e.clientY - rect.top) * scaleY;
    input.mouseActive = true;
    input.mouseAge = 0;
  }

  function onMouseDown(e) {
    if (e.button === 0) input.dash = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  input.consume = function consume(code) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };

  input.clearPressed = function clearPressed() {
    input.pressed.clear();
  };

  input.tick = function tick(dt) {
    input.mouseAge += dt;
    if (input.mouseAge > 3) input.mouseActive = false;
  };

  return input;
}
