'use client';
import * as React from 'react';
import { Draggable } from '../../draggable';
import type { AcceptedDragPayload } from '../../utils/drag-and-drop/types';
import type { BaseUIGenericEventDetails } from '../../internals/createBaseUIEventDetails';
import { useListboxItemElement, renderListboxItem } from '../item/ListboxItem';
import type { ListboxItemProps, ListboxItemState } from '../item/ListboxItem';
import type { ListboxItemId } from '../utils/ListboxItemId';
import type { ListboxReorderDestination, ListboxReorderDropPosition } from '../sorting/types';
import { useListboxExternalDrop } from './useListboxExternalDrop';

/**
 * A complete listbox item that also accepts drags from outside this listbox.
 * Same-listbox drags remain owned by the reordering provider.
 * External drops are pointer-only for now; keyboard support is a work in progress.
 * Renders a `<div>` element.
 *
 * Documentation: [Base UI Listbox](https://base-ui.com/react/components/listbox)
 */
export const ListboxItemExternalDropTarget = React.forwardRef(
  function ListboxItemExternalDropTarget<
    TAccept extends Draggable.Accept<unknown> = Draggable.Kind<unknown>,
    TItem = any,
  >(
    props: ListboxItemExternalDropTargetProps<TAccept, TItem>,
    ref: React.ForwardedRef<HTMLElement>,
  ) {
    const {
      accept,
      canDrop,
      getDropPosition,
      onDropPositionChange,
      onDraggableDrop,
      dropDisabled,
      ...itemProps
    } = props;
    const item = useListboxItemElement(itemProps, ref);
    const external = useListboxExternalDrop(item.store, item.dropItem, {
      accept,
      canDrop,
      getDropPosition,
      onDropPositionChange,
      onDraggableDrop,
      dropDisabled,
    });
    return renderListboxItem(item, {
      targetProps: external.targetProps,
      render: (element) => (
        <Draggable.Provider>
          <Draggable.Target
            {...external.targetProps}
            data-disabled={item.dropItem.disabled ? '' : undefined}
            render={element}
          />
        </Draggable.Provider>
      ),
    });
  },
) as <TAccept extends Draggable.Accept<unknown> = Draggable.Kind<unknown>, TItem = any>(
  props: ListboxItemExternalDropTargetProps<TAccept, TItem> & React.RefAttributes<HTMLElement>,
) => React.JSX.Element;

export interface ListboxItemExternalDropTargetPositionContext<TPayload = unknown, TItem = any> {
  /** The incoming drag source. */
  source: Draggable.Root.Record<TPayload>;
  /** The item under the pointer. */
  item: TItem;
  itemId: ListboxItemId;
  /** The zero-based index across the entire list, including all groups. */
  index: number;
  /** The ID of the item's group, or null when it isn't in a group. */
  groupId: string | null;
  /** Returns where the pointer is within the item, as a fraction of its width and height. */
  getLocalPoint: () => Draggable.Target.LocalPoint;
}
export interface ListboxItemExternalDropTargetDropContext<
  TPayload = unknown,
  TItem = any,
> extends ListboxItemExternalDropTargetPositionContext<TPayload, TItem> {
  /** Where the drop lands relative to the item under the pointer. */
  dropPosition: ListboxReorderDropPosition;
  /**
   * Where to insert the dropped content in the listbox: the index across the entire
   * list, including groups. Not relative to the group.
   */
  destination: ListboxReorderDestination;
}
/**
 * The event details passed to `onDraggableDrop`: the drop target's event details, along
 * with the accepted drop and its resolved destination.
 */
// An interface so the API reference prints its name instead of expanding it.
export interface ListboxItemExternalDropTargetDropEventDetails<TPayload = unknown, TItem = any>
  extends
    Draggable.Target.DropEventDetails<TPayload>,
    ListboxItemExternalDropTargetDropContext<TPayload, TItem> {}
export type ListboxItemExternalDropTargetDropEventReason =
  ListboxItemExternalDropTargetDropEventDetails['reason'];
/** The event details passed to `onDropPositionChange`: why the drop targets under the pointer changed. */
export type ListboxItemExternalDropTargetDropPositionChangeEventDetails = BaseUIGenericEventDetails<
  Draggable.Root.TargetChangeEventReason,
  Pick<Draggable.Root.TargetChangeEventDetails, 'location'>
>;
export type ListboxItemExternalDropTargetDropPositionChangeEventReason =
  ListboxItemExternalDropTargetDropPositionChangeEventDetails['reason'];
export interface ListboxItemExternalDropTargetOptions<
  TAccept extends Draggable.Accept<unknown> = Draggable.Kind<unknown>,
  TItem = any,
> {
  /** One or more kinds of external drag sources accepted by this item. */
  accept: TAccept;
  /** Disables external drops without disabling selection or internal reordering. @default false */
  dropDisabled?: boolean | undefined;
  /**
   * Validates the resolved destination. Return `false` to skip this item and let an
   * enclosing target receive the drop, or `'reject'` to block the drop on this item and
   * the targets enclosing it.
   */
  canDrop?:
    | ((
        context: ListboxItemExternalDropTargetDropContext<AcceptedDragPayload<TAccept>, TItem>,
      ) => boolean | 'reject')
    | undefined;
  /** Overrides the default before/after placement. Returning null rejects the drop. */
  getDropPosition?:
    | ((
        context: ListboxItemExternalDropTargetPositionContext<AcceptedDragPayload<TAccept>, TItem>,
      ) => ListboxReorderDropPosition['placement'] | ListboxReorderDropPosition | null)
    | undefined;
  /**
   * Event handler called when the placement of an incoming drag changes.
   * Receives null when the placement clears.
   */
  onDropPositionChange?:
    | ((
        position: ListboxReorderDropPosition | null,
        eventDetails: ListboxItemExternalDropTargetDropPositionChangeEventDetails,
      ) => void)
    | undefined;
  /**
   * Event handler called when an accepted external drag is dropped on the item.
   * Does not insert or remove items. `eventDetails.destination` is where to insert
   * the dropped content.
   */
  onDraggableDrop?:
    | ((
        eventDetails: ListboxItemExternalDropTargetDropEventDetails<
          AcceptedDragPayload<TAccept>,
          TItem
        >,
      ) => void)
    | undefined;
}
export interface ListboxItemExternalDropTargetProps<
  TAccept extends Draggable.Accept<unknown> = Draggable.Kind<unknown>,
  TItem = any,
>
  extends Omit<ListboxItemProps, 'value'>, ListboxItemExternalDropTargetOptions<TAccept, TItem> {
  /**
   * A unique value that identifies this listbox item.
   */
  value: TItem;
}
export type ListboxItemExternalDropTargetState = ListboxItemState;

export namespace ListboxItemExternalDropTarget {
  export type Props<
    TAccept extends Draggable.Accept<unknown> = Draggable.Kind<unknown>,
    TItem = any,
  > = ListboxItemExternalDropTargetProps<TAccept, TItem>;
  export type State = ListboxItemExternalDropTargetState;
  export type PositionContext<
    TPayload = unknown,
    TItem = any,
  > = ListboxItemExternalDropTargetPositionContext<TPayload, TItem>;
  export type DropContext<
    TPayload = unknown,
    TItem = any,
  > = ListboxItemExternalDropTargetDropContext<TPayload, TItem>;
  export type DropEventDetails<
    TPayload = unknown,
    TItem = any,
  > = ListboxItemExternalDropTargetDropEventDetails<TPayload, TItem>;
  export type DropEventReason = ListboxItemExternalDropTargetDropEventReason;
  export type DropPositionChangeEventDetails =
    ListboxItemExternalDropTargetDropPositionChangeEventDetails;
  export type DropPositionChangeEventReason =
    ListboxItemExternalDropTargetDropPositionChangeEventReason;
}
