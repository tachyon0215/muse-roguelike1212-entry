// Mouse and keyboard input: clicks are converted to canvas coordinates and
// handed to the click handler; number keys pick a card, E or Enter ends the
// turn, and Enter also confirms on menu-like screens.
export function createInput(canvas, handlers) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('click', (event) => {
    const point = toGameCoords(event);
    handlers.onClick(point.x, point.y);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = toGameCoords(event);
    handlers.onMove(point.x, point.y);
  });
  window.addEventListener('keydown', (event) => {
    handlers.onKey(event.key);
  });
  return { toGameCoords };
}
