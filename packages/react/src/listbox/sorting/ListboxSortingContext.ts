'use client';
import * as React from 'react';
import type { ExternalDropTargetProps } from '../../internals/sorting/SortableDropProvider';
import type { ListboxItemId } from '../utils/ListboxItemId';
import type { ListboxItemDraggableProps } from '../item/ListboxItem';
import type { ListboxReorderItem, ListboxReorderParameters } from './types';

export interface ListboxSortingItemRecord<Value = any> extends Omit<
  ListboxReorderItem<Value>,
  'itemId'
> {
  id: ListboxItemId;
  disabled: boolean;
}

export interface ListboxSortingContextValue {
  disabled: boolean;
  isDisabled: (item: ListboxSortingItemRecord) => boolean;
  isItemReorderable: ListboxReorderParameters['isItemReorderable'];
  scheduleReconcile: () => void;
  setupItem: (
    id: ListboxItemId,
    element: HTMLElement,
    item: React.RefObject<Omit<ListboxSortingItemRecord, 'id'>>,
  ) => () => void;
  handleKeyDown: (event: React.KeyboardEvent, id: ListboxItemId) => void;
}

export const ListboxSortingContext = React.createContext<ListboxSortingContextValue | undefined>(
  undefined,
);

/** What pointer reordering needs to know about the item it wraps. */
export interface ListboxSortableRenderRow {
  itemId: ListboxItemId;
  /** The item's value, which keys the preview of a row that a drop remounts. */
  value: unknown;
  /** Whether the item is disabled. */
  disabled: boolean;
  /** Whether `isItemReorderable` lets the item move. */
  reorderable: boolean;
}

export interface ListboxSortableContextValue {
  renderItem: (
    element: React.ReactElement,
    row: ListboxSortableRenderRow,
    props: ListboxItemDraggableProps | undefined,
    external?: ExternalDropTargetProps,
  ) => React.ReactElement;
}

/**
 * Wraps each item in the pointer reordering drag source and drop target. Provided by
 * `Listbox.ReorderProvider` inside the root, so Item and keyboard reordering don't bundle the
 * drag implementation.
 */
export const ListboxSortableContext = React.createContext<ListboxSortableContextValue | undefined>(
  undefined,
);

/** The item a reordering part renders in. */
export interface ListboxSortableRow {
  /** The item's reordering ID, or `undefined` until it has one. */
  itemId: ListboxItemId | undefined;
  /**
   * Whether the row is a copy, such as the one `Listbox.ReorderPreview` renders. The live row
   * keeps the drag registration.
   */
  mirror: boolean;
}

export const ListboxSortableRowContext = React.createContext<ListboxSortableRow | undefined>(
  undefined,
);

/**
 * Reads the pointer reordering of the listbox a reordering part belongs to, and the row it
 * renders in.
 */
export function useListboxSortablePart(part: string): ListboxSortableRow {
  const context = React.useContext(ListboxSortableContext);
  const row = React.useContext(ListboxSortableRowContext);
  if (row === undefined) {
    throw new Error(
      `Base UI: <Listbox.${part}> must be placed within <Listbox.Item>. ` +
        'It customizes the pointer reordering of the item it renders in. ' +
        `Move <Listbox.${part}> inside the <Listbox.Item> it belongs to.`,
    );
  }
  if (context === undefined) {
    throw new Error(
      `Base UI: <Listbox.${part}> must be placed in a listbox wrapped in <Listbox.ReorderProvider>. ` +
        'It customizes pointer reordering, which a listbox without the provider does not have. ' +
        'Wrap the <Listbox.Root> it belongs to in <Listbox.ReorderProvider>. ' +
        'See https://base-ui.com/react/components/listbox#reorder-handle-and-preview.',
    );
  }
  return row;
}

/** Public movement metadata excludes internal interaction state. */
export function toSortingItem<Value>(
  item: Omit<ListboxSortingItemRecord<Value>, 'disabled'>,
): ListboxReorderItem<Value> {
  return { itemId: item.id, value: item.value, index: item.index, groupId: item.groupId };
}
