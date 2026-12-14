/**
 * Present when the listbox item is selected.
 */
export const selected = 'data-selected';
/**
 * Present when the listbox item is highlighted, by focus or by the pointer moving over it.
 */
export const highlighted = 'data-highlighted';
/**
 * Present when the listbox item is disabled.
 */
export const disabled = 'data-disabled';
/**
 * Present while the item participates in an active pointer reorder, including the selected
 * items that move with the item picked up. Items that can't be reordered are excluded.
 * Removed when the gesture ends or is canceled; not set by keyboard reordering.
 * Unlike `data-dragging`, this does not mean the item was physically picked up.
 */
export const moving = 'data-moving';
/** Present only on the item physically picked up. Managed by the drag engine. */
export const dragging = 'data-dragging';
/**
 * Present on the item picked up after a pointer drop, until its drag preview's ending
 * animation finishes. Managed by the drag engine.
 */
export const settling = 'data-settling';
/**
 * The reordering or external drop destination: before or after.
 * @type {'before' | 'after'}
 */
export const dropPosition = 'data-drop-position';
/**
 * Present when the item is the current pointer reordering or external drop destination.
 * Follows the resolved destination, which `getDropPosition` can redirect, rather than the item
 * under the pointer.
 */
export const dragOver = 'data-drag-over';
