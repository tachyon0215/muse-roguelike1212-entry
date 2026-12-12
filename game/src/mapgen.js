// The branching room map: five columns from the entrance to the boss.
// Each column holds 1-3 rooms; every room links forward to one or two rooms
// in the next column, so each run offers real route choices.
export const NODE_START = 'start';
export const NODE_BATTLE = 'battle';
export const NODE_ELITE = 'elite';
export const NODE_REST = 'rest';
export const NODE_SHOP = 'shop';
export const NODE_EVENT = 'event';
export const NODE_BOSS = 'boss';

export const NODE_LABELS = {
  start: 'Entrance', battle: 'Battle', elite: 'Elite', rest: 'Rest',
  shop: 'Shop', event: 'Event', boss: 'BOSS',
};
export const NODE_GLYPHS = {
  start: 'S', battle: '⚔', elite: 'E', rest: '♥', shop: '$', event: '?', boss: 'B',
};

const COLUMN_TYPES = [
  ['start'],
  ['battle', 'battle', 'event'],
  ['battle', 'elite', 'shop'],
  ['rest', 'battle', 'event'],
  ['boss'],
];
const COLUMN_Y = [[350], [190, 350, 510], [170, 350, 530], [190, 350, 510], [350]];

export function generateMap(rng) {
  const nodes = [];
  COLUMN_TYPES.forEach((types, column) => {
    const shuffled = column === 1 || column === 2 || column === 3 ? rng.shuffle(types.slice()) : types.slice();
    shuffled.forEach((type, row) => {
      nodes.push({
        id: `${column}-${row}`, column, row, type,
        x: 110 + column * 190, y: COLUMN_Y[column][row],
        next: [], cleared: false,
      });
    });
  });
  for (let column = 0; column < 4; column += 1) {
    const here = nodes.filter((n) => n.column === column);
    const ahead = nodes.filter((n) => n.column === column + 1);
    here.forEach((node, index) => {
      // Rows are laid out in the same order in both columns, so the primary
      // link joins a room to the room at its own height: routes read as
      // three rough lanes with occasional cross-links between them.
      const primary = ahead[Math.min(index, ahead.length - 1)];
      node.next.push(primary.id);
      if (ahead.length > 1 && rng.chance(0.55)) {
        const extra = rng.pick(ahead);
        if (!node.next.includes(extra.id)) node.next.push(extra.id);
      }
    });
    // Guarantee every room ahead is reachable from somewhere.
    ahead.forEach((target) => {
      const linked = here.some((node) => node.next.includes(target.id));
      if (!linked) rng.pick(here).next.push(target.id);
    });
  }
  return nodes;
}

export function reachableNodeIds(nodes, currentId) {
  if (!currentId) {
    const start = nodes.find((n) => n.type === NODE_START);
    return start ? [start.id] : [];
  }
  const current = nodes.find((n) => n.id === currentId);
  return current ? current.next.slice() : [];
}
