// Where each tile of a chutes-and-ladders path goes on screen. The path starts
// at the bottom left and changes direction on every row.

export const pathColumns = (length: number) =>
  Math.min(10, Math.max(5, Math.ceil(Math.sqrt(length))));

/** Column and row, both from 0 at the top left. */
export function placeOnPath(position: number, length: number) {
  const columns = pathColumns(length);
  const rowFromBottom = Math.floor(position / columns);
  const step = position % columns;
  return {
    column: rowFromBottom % 2 === 0 ? step : columns - 1 - step,
    row: Math.ceil(length / columns) - 1 - rowFromBottom,
  };
}
