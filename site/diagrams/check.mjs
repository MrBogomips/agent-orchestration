// What a diagram must hold before it is drawn: both languages, one main box and one hot arrow at most, and every part
// inside its drawing. Whether a label fits its box depends on the fonts: the harness's browser gate measures that.
import { DOWN_WIDTH } from './parts.mjs';

const textsOf = (part) => {
  if (part.part === 'box') return [part.title, ...part.detail];
  if (part.part === 'arrow') return part.label ? [part.label[2]] : [];
  return part.part === 'words' ? [part.text] : [];
};

const isText = (text) => typeof text === 'string' && text.trim() !== '';
const isSaid = (text) => isText(text) || (Array.isArray(text) && text.length === 2 && text.every(isText));

function cornersOf(part) {
  if (part.part === 'box' || part.part === 'group') {
    const [x, y, w, h] = part.at;
    return [[x, y], [x + w, y + h]];
  }
  if (part.part === 'arrow' || part.part === 'line') return part.points;
  if (part.part === 'ring') return [[part.x - part.r, part.y - part.r], [part.x + part.r, part.y + part.r]];
  return [[part.x, part.y]];
}

function drawingProblems(where, { size: [width, height], parts }) {
  const problems = [];
  for (const part of parts) {
    for (const text of textsOf(part)) if (!isSaid(text)) problems.push(`${where}: ${JSON.stringify(text)} is not a text or a pair [English, Italian]`);
    if (part.part === 'box' && part.detail.length > 3) problems.push(`${where}: a box has more than three lines of detail`);
    for (const [x, y] of cornersOf(part)) if (x < 0 || y < 0 || x > width || y > height) problems.push(`${where}: a ${part.part} leaves the drawing at ${x}, ${y}`);
  }
  if (parts.filter((part) => part.main).length > 1) problems.push(`${where}: more than one main box`);
  if (parts.filter((part) => part.hot).length > 1) problems.push(`${where}: more than one hot arrow`);
  return problems;
}

/** The problems of the diagrams in `diagrams`, by id, one line each. */
export function diagramProblems(diagrams) {
  return Object.entries(diagrams).flatMap(([id, { title, description, across, down }]) => [
    ...[title, description].filter((text) => !Array.isArray(text) || !isSaid(text)).map((text) => `diagram ${id}: ${JSON.stringify(text)} is not a pair [English, Italian]`),
    ...(down.size[0] === DOWN_WIDTH ? [] : [`diagram ${id}, down: ${down.size[0]} wide, not ${DOWN_WIDTH}`]),
    ...drawingProblems(`diagram ${id}, across`, across),
    ...drawingProblems(`diagram ${id}, down`, down),
  ]);
}
