import type { BaseUIChangeEventDetails } from '../../internals/createBaseUIEventDetails';
import type { REASONS } from '../../internals/reasons';
import type { ListboxItemId } from '../utils/ListboxItemId';

/** The ID and position of an item before reordering moves it. */
export interface ListboxReorderItemDetails {
  itemId: ListboxItemId;
  /**
   * Zero-based item index across the entire list, including all groups.
   * This is not an index within the item's group.
   */
  index: number;
  /** The containing group's ID, or null for an ungrouped item. */
  groupId: string | null;
}

/** An item that reordering moves, with its position before the move. */
export interface ListboxReorderItem<Value = any> extends ListboxReorderItemDetails {
  value: Value;
}

/** Where reordering inserts the moved items. */
export interface ListboxReorderDestination {
  /**
   * Zero-based insertion index across the entire list, including all groups,
   * before removing the moved items. This is not an index within the destination group.
   */
  index: number;
  /** Group of the destination item, or null for ungrouped items. */
  groupId: string | null;
}

export interface ListboxReorderMove<Value = any> {
  /** Items being moved, in list order. */
  items: ListboxReorderItem<Value>[];
  /** Insertion position before removing the moved items from their original positions. */
  destination: ListboxReorderDestination;
}

/** Where a pointer reorder or an external drop lands. */
export interface ListboxReorderDropPosition {
  /** The ID of the item the drop is placed against. */
  itemId: ListboxItemId;
  placement: 'before' | 'after';
  /**
   * Override the zero-based insertion index across the entire list, including all
   * groups, before removing the moved items. Not relative to the destination group.
   */
  index?: number | undefined;
}

/** The event details passed to `onItemsReorder`. */
export type ListboxItemsReorderEventDetails<Value = any> = Omit<
  BaseUIChangeEventDetails<typeof REASONS.none>,
  'reason'
> &
  ListboxReorderMove<Value> & {
    reason: typeof REASONS.keyboard | typeof REASONS.drag;
    /** Complete proposed order, including group membership. Use this when moving items between groups. */
    order: ListboxReorderItem<Value>[];
  };

export interface ListboxReorderAnnouncementParameters<Value = any> {
  /** Moved items with their current values and positions. */
  items: ListboxReorderItem<Value>[];
  /**
   * Resulting position of the first moved item, or null if none remain or nothing moved.
   * The index is relative to the whole list after the operation.
   */
  destination: ListboxReorderDestination | null;
  reason: 'keyboard' | 'drag';
  /**
   * - `'moved'`, `'unchanged'`, `'canceled'`: how a completed move or a pointer reorder ended.
   * - `'blocked'`: a keyboard move can't go in `direction`.
   */
  outcome: 'moved' | 'unchanged' | 'canceled' | 'blocked';
  /** The arrow key direction of a keyboard move, or `null` for pointer reordering. */
  direction: 'up' | 'down' | 'left' | 'right' | null;
}

export interface ListboxReorderParameters<Value = any> {
  /**
   * Whether reordering is disabled.
   * Reordering is also unavailable while the Listbox is disabled.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Event handler called when reordering proposes a new order, with all values in that order.
   * Render the items in this order to accept the move.
   */
  onItemsReorder: (values: Value[], eventDetails: ListboxItemsReorderEventDetails<Value>) => void;
  /**
   * Whether an item can be moved. Receives the item's value, then its ID and position.
   * Return `false` to keep it in place while it stays selectable and available as a destination;
   * its `Listbox.ReorderHandle` then has `data-disabled`.
   * Memoize this function: a new one is called again for every item.
   */
  isItemReorderable?: ((value: Value, details: ListboxReorderItemDetails) => boolean) | undefined;
  /**
   * Customizes polite announcements for keyboard moves and final pointer outcomes.
   * Return `undefined` to use the default text.
   */
  getAnnouncement?:
    ((parameters: ListboxReorderAnnouncementParameters<Value>) => string | undefined) | undefined;
  /** Additional move restrictions, applied to keyboard and pointer reordering. */
  canMoveItems?: ((move: ListboxReorderMove<Value>) => boolean) | undefined;
}
