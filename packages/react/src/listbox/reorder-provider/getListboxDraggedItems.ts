import type { Draggable } from '../../draggable';
import type { ListboxItemId } from '../utils/ListboxItemId';
import { getListboxDropItems } from '../sorting/useListboxDropItem';
import type { ListboxReorderProviderDragPayload } from './ListboxReorderProvider';

/** The items a Listbox drag carries, as `Listbox.getDraggedItems()` returns them. */
export interface ListboxDraggedItems<Value = any> {
  /** The IDs of the dragged items, in list order. */
  itemIds: ListboxItemId[];
  /**
   * The values of the dragged items, in the order of `itemIds`, captured when the drag started.
   * Values are not deep-cloned.
   */
  items: Value[];
}

// Each drag's items, by its source record, which every callback of the drag shares.
const draggedItemsBySource = new WeakMap<object, ListboxDraggedItems>();
// Each listbox's latest drag, by collection. `useActiveDrag()` returns copies of the source
// record, and only while their drag is in progress, so the latest drag is theirs.
const latestDragByCollection = new WeakMap<
  object,
  { itemId: ListboxItemId; draggedItems: ListboxDraggedItems }
>();

/**
 * Records the items a drag carries: when it starts, and again when a dragged item remounts
 * with another ID.
 */
export function setListboxDraggedItems<Value>(
  source: Draggable.Root.Record<ListboxReorderProviderDragPayload>,
  draggedItems: ListboxDraggedItems<Value>,
): void {
  const { itemId, collectionId } = source.payload;
  draggedItemsBySource.set(source, draggedItems);
  latestDragByCollection.set(collectionId, { itemId, draggedItems });
}

/**
 * Returns the items a Listbox drag carries: the selection when the drag started on a selected
 * item, or the item alone. They are captured when the drag starts and stay tied to that drag,
 * so a drop handler that awaits still reads its own items.
 *
 * Accepts the `source` of a drag event or of `Draggable.useActiveDrag()`. For a source that
 * no Listbox picked up, returns its `itemId` alone.
 *
 * Documentation: [Base UI Listbox](https://base-ui.com/react/components/listbox#getdraggeditems)
 *
 * @param source The drag source, whose payload is a `Listbox.ReorderProvider.DragPayload`.
 */
export function getListboxDraggedItems<Value = any>(
  source: Draggable.Root.Record<ListboxReorderProviderDragPayload>,
): ListboxDraggedItems<Value> {
  const draggedItems = draggedItemsBySource.get(source);
  if (draggedItems) {
    return draggedItems;
  }
  const { itemId, collectionId } = source.payload;
  const latest = latestDragByCollection.get(collectionId);
  if (latest?.itemId === itemId) {
    return latest.draggedItems;
  }
  const item = getListboxDropItems(collectionId).get(itemId)?.();
  return { itemIds: [itemId], items: item ? [item.value as Value] : [] };
}
