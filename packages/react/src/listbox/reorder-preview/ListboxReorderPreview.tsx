'use client';
import * as React from 'react';
import { Draggable } from '../../draggable';
import type { ListboxItemId } from '../utils/ListboxItemId';
import { useListboxRootContext } from '../root/ListboxRootContext';
import {
  ListboxSortableRowContext,
  useListboxSortablePart,
} from '../sorting/ListboxSortingContext';
import type { ListboxSortableRow } from '../sorting/ListboxSortingContext';
import type { ListboxReorderProviderDragPayload } from '../reorder-provider/ListboxReorderProvider';
import { getListboxDraggedItems } from '../reorder-provider/getListboxDraggedItems';
import type { ListboxDraggedItems } from '../reorder-provider/getListboxDraggedItems';

/**
 * Shows a preview that follows the pointer while the item is dragged. Render inside a
 * reorderable item. Without children, it renders the item again.
 * Renders a `<div>` element, or the item's element when empty, in a portal.
 *
 * Documentation: [Base UI Listbox](https://base-ui.com/react/components/listbox)
 */
export function ListboxReorderPreview<Value = any>(props: ListboxReorderPreview.Props<Value>) {
  const { children, offset, modifiers, container, ...previewProps } = props;
  const row = useListboxSortablePart('ReorderPreview');
  // The copy of the item registers nothing with the listbox.
  const mirrorRow = React.useMemo<ListboxSortableRow>(
    () => ({ itemId: row.itemId, mirror: true }),
    [row.itemId],
  );
  if (row.mirror || row.itemId === undefined) {
    return null;
  }
  return (
    <Draggable.Portal container={container}>
      <Draggable.Positioner offset={offset} modifiers={modifiers}>
        <ListboxSortableRowContext.Provider value={mirrorRow}>
          <Draggable.Preview {...previewProps}>
            {typeof children === 'function' ? (
              <DraggedItemsContent<Value> itemId={row.itemId}>{children}</DraggedItemsContent>
            ) : (
              children
            )}
          </Draggable.Preview>
        </ListboxSortableRowContext.Provider>
      </Draggable.Positioner>
    </Draggable.Portal>
  );
}

function DraggedItemsContent<Value>(props: {
  itemId: ListboxItemId;
  children: (draggedItems: ListboxDraggedItems<Value>) => React.ReactNode;
}) {
  const { itemId, children } = props;
  const store = useListboxRootContext();
  const activeSource = Draggable.useActiveDrag();
  // The drag ends before the preview settles. Keep showing its items meanwhile, even when
  // another drag starts, which only replaces them if it picks up this item again. The items
  // are resolved once, while this drag is still the listbox's latest.
  const [drag, setDrag] = React.useState(() => resolveDrag<Value>(activeSource, store, itemId));
  if (
    activeSource !== null &&
    activeSource !== drag?.source &&
    isDragOfRow(activeSource, store, itemId)
  ) {
    setDrag(resolveDrag<Value>(activeSource, store, itemId));
  }
  if (drag === null) {
    return null;
  }
  return children(drag.draggedItems);
}

function resolveDrag<Value>(
  source: Draggable.Root.Record | null,
  store: object,
  itemId: ListboxItemId,
): { source: Draggable.Root.Record; draggedItems: ListboxDraggedItems<Value> } | null {
  if (source === null || !isDragOfRow(source, store, itemId)) {
    return null;
  }
  // The enclosing reorderable item owns this draggable's payload.
  const listboxSource = source as Draggable.Root.Record<ListboxReorderProviderDragPayload>;
  return { source, draggedItems: getListboxDraggedItems<Value>(listboxSource) };
}

function isDragOfRow(source: Draggable.Root.Record, store: object, itemId: ListboxItemId) {
  const payload = source.payload as Partial<ListboxReorderProviderDragPayload> | undefined;
  return payload?.collectionId === store && payload.itemId === itemId;
}

export interface ListboxReorderPreviewProps<Value = any> extends Omit<
  Draggable.Preview.Props,
  'children'
> {
  /**
   * Where the preview sits relative to the pointer. Read when the preview first renders.
   * @default 'source'
   */
  offset?: Draggable.Positioner.Offset | undefined;
  /**
   * One or more modifiers that constrain the preview only. The drop position still
   * follows the pointer. Read when the preview first renders.
   */
  modifiers?: Draggable.Root.Modifiers | undefined;
  /**
   * A parent element to render the preview's portal into.
   * @default document.body
   */
  container?: Draggable.Portal.Props['container'] | undefined;
  /**
   * The preview content. Pass a function to build it from the dragged items.
   * Omit it to render the item again.
   */
  children?: React.ReactNode | ((draggedItems: ListboxDraggedItems<Value>) => React.ReactNode);
}

export interface ListboxReorderPreviewState extends Draggable.Preview.State {}

export namespace ListboxReorderPreview {
  export type Props<Value = any> = ListboxReorderPreviewProps<Value>;
  export type State = ListboxReorderPreviewState;
}
