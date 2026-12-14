'use client';
import * as React from 'react';
import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useRefWithInit } from '@base-ui/utils/useRefWithInit';
import { useAnimationFrame } from '@base-ui/utils/useAnimationFrame';
import { useIsoLayoutEffect } from '@base-ui/utils/useIsoLayoutEffect';
import { getTarget, closest } from '@base-ui/utils/shadowDom';
import { ownerWindow } from '@base-ui/utils/owner';
import { isInteractiveElement } from '../../utils/popups/element';
import * as DraggablePreviewDataAttributes from '../../draggable/preview/DraggablePreviewDataAttributes';
import { useDirection } from '../../internals/direction-context';
import { createChangeEventDetails } from '../../internals/createBaseUIEventDetails';
import { REASONS } from '../../internals/reasons';
import type { ListboxItemId } from '../utils/ListboxItemId';
import { useListboxRootContext } from '../root/ListboxRootContext';
import { getSelectedValueSet } from '../utils/listSelection';
import { toSortingItem } from './ListboxSortingContext';
import type { ListboxSortingItemRecord, ListboxSortingContextValue } from './ListboxSortingContext';
import type {
  ListboxReorderAnnouncementParameters,
  ListboxReorderDestination,
  ListboxReorderParameters,
} from './types';

/**
 * The rendered options of the list, in order. A drag preview rendered in the list copies an
 * option, so it's excluded.
 */
const OPTION_SELECTOR = `[role="option"]:not([${DraggablePreviewDataAttributes.dragPreview}])`;

/** Whether two values are the same, as the listbox compares selected values. */
export function isSameValue(a: unknown, b: unknown) {
  return a === b || (Number.isNaN(a) && Number.isNaN(b));
}

/** A move of internal item records, reported as a `ListboxReorderMove`. */
export interface ListboxSortingMove<Value = any> {
  items: ListboxSortingItemRecord<Value>[];
  destination: ListboxReorderDestination;
}

type ListboxSortingDirection = NonNullable<ListboxReorderAnnouncementParameters['direction']>;

// Word Joiner is invisible and zero-width, so toggling it changes the region's text
// without changing what is read.
const REPEAT_MARKER = '\u2060';

export function useListboxSorting<Value>(props: ListboxReorderParameters<Value>) {
  const store = useListboxRootContext();
  const rootDisabled = store.useState('disabled');
  const disabled = rootDisabled || !!props.disabled;
  const isItemReorderable = props.isItemReorderable;
  const direction = useDirection();
  const frame = useAnimationFrame();
  const [announcement, setAnnouncement] = React.useState('');
  const pending = React.useRef<{
    order: ListboxSortingItemRecord<Value>[];
    sourceValue: Value;
    parameters: ListboxSortingMove<Value> | null;
    outcome?: 'moved' | 'unchanged' | 'canceled' | undefined;
    reason: 'keyboard' | 'drag';
    direction: ListboxSortingDirection | null;
  } | null>(null);
  const records = useRefWithInit(
    () =>
      new Map<
        ListboxItemId,
        {
          element: HTMLElement;
          item: React.RefObject<Omit<ListboxSortingItemRecord<Value>, 'id'>>;
        }
      >(),
  ).current;

  const getOrderedItems = useStableCallback((): ListboxSortingItemRecord<Value>[] => {
    const order = new Map<Element, number>();
    store.state.listElement
      ?.querySelectorAll(OPTION_SELECTOR)
      .forEach((element, index) => order.set(element, index));
    return [...records]
      .filter(([, record]) => record.element.isConnected)
      .sort(
        (a, b) =>
          (order.get(a[1].element) ?? a[1].item.current.index) -
          (order.get(b[1].element) ?? b[1].item.current.index),
      )
      .map(([id, record], index) => ({ ...record.item.current, id, index }));
  });
  const isDisabled = React.useCallback(
    (item: ListboxSortingItemRecord<Value>) =>
      disabled ||
      item.disabled ||
      (isItemReorderable != null &&
        !isItemReorderable(item.value, {
          itemId: item.id,
          index: item.index,
          groupId: item.groupId,
        })),
    [disabled, isItemReorderable],
  );
  const getItemIds = useStableCallback((id: ListboxItemId) => {
    const items = getOrderedItems();
    const source = items.find((item) => item.id === id);
    if (!source || isDisabled(source)) {
      return [];
    }
    const selected = getSelectedValueSet(store.state.value);
    const isSelected = (item: ListboxSortingItemRecord<Value>) => selected.has(item.value);
    return (
      isSelected(source) ? items.filter((item) => isSelected(item) && !isDisabled(item)) : [source]
    ).map((item) => item.id);
  });
  const canMove = useStableCallback(
    (ids: ListboxItemId[], destination: ListboxReorderDestination) => {
      const ordered = getOrderedItems();
      const items = ordered.filter((item) => ids.includes(item.id));
      return (
        !disabled &&
        items.length > 0 &&
        items.length === ids.length &&
        items.every((item) => !isDisabled(item)) &&
        Number.isInteger(destination.index) &&
        destination.index >= 0 &&
        destination.index <= ordered.length &&
        (props.canMoveItems?.({ items: items.map(toSortingItem), destination }) ?? true)
      );
    },
  );
  const clearAnnouncement = useStableCallback(() => {
    pending.current = null;
    setAnnouncement('');
  });
  const getLabel = useStableCallback((items: ListboxSortingItemRecord<Value>[]) =>
    items
      .map(
        (item) =>
          store.getLabelAt(store.indexOfValue(item.value)) ??
          records.get(item.id)?.element.textContent ??
          String(item.value),
      )
      .join(', '),
  );
  const announce = useStableCallback(
    (parameters: ListboxReorderAnnouncementParameters<Value>, fallback: string) => {
      const text = props.getAnnouncement?.(parameters) ?? fallback;
      // Toggled so that the live region changes, and announces a repeated message again.
      setAnnouncement((previous) =>
        text !== '' && previous === text ? `${text}${REPEAT_MARKER}` : text,
      );
    },
  );
  const reconcile = useStableCallback(() => {
    if (disabled) {
      pending.current = null;
    }
    const proposal = pending.current;
    if (!proposal) {
      return;
    }
    const items = getOrderedItems();
    if (
      items.length !== proposal.order.length ||
      !items.every(
        (item, index) =>
          isSameValue(item.value, proposal.order[index].value) &&
          item.groupId === proposal.order[index].groupId,
      )
    ) {
      return;
    }
    pending.current = null;
    const index = items.findIndex((item) => isSameValue(item.value, proposal.sourceValue));
    if (index < 0) {
      return;
    }
    // Focus follows the moved item, which can lose it when the list moves its element.
    const element = records.get(items[index].id)?.element;
    const listIndex = store.indexOfValue(items[index].value);
    if (listIndex !== -1) {
      store.highlightItem(listIndex);
    }
    element?.focus();
    if (proposal.parameters) {
      const moved = items.filter((item) =>
        proposal.parameters!.items.some((entry) => isSameValue(entry.value, item.value)),
      );
      const first = moved[0];
      const destination = first ? { index: first.index, groupId: first.groupId } : null;
      const outcome = proposal.outcome ?? 'moved';
      const fallback = {
        canceled: 'Reordering canceled.',
        unchanged: 'Order unchanged.',
        moved: `Moved ${getLabel(moved)} to position ${(first?.index ?? index) + 1} of ${items.length}.`,
      }[outcome];
      announce(
        {
          items: moved.map(toSortingItem),
          destination,
          reason: proposal.reason,
          outcome,
          direction: proposal.direction,
        },
        fallback,
      );
    }
  });
  const scheduleReconcile = useStableCallback(() => frame.request(reconcile));
  useIsoLayoutEffect(reconcile);

  const notifyOrder = useStableCallback(
    (
      items: ListboxSortingItemRecord<Value>[],
      parameters: ListboxSortingMove<Value>,
      event: Event,
      reason: typeof REASONS.drag | typeof REASONS.keyboard,
    ) => {
      const details = createChangeEventDetails(reason, undefined, undefined, {
        ...parameters,
        items: parameters.items.map(toSortingItem),
        order: items.map((item, index) => ({ ...toSortingItem(item), index })),
        event,
      });
      props.onItemsReorder(
        items.map((item) => item.value),
        details,
      );
      return !details.isCanceled;
    },
  );
  const move = useStableCallback(
    (
      ids: ListboxItemId[],
      destination: ListboxReorderDestination,
      event: Event,
      sourceId = ids[0],
      reason: typeof REASONS.drag | typeof REASONS.keyboard = REASONS.drag,
      direction: ListboxSortingDirection | null = null,
      propose?: (
        current: ListboxSortingItemRecord<Value>[],
        next: ListboxSortingItemRecord<Value>[],
        notify: () => boolean,
      ) => boolean,
    ) => {
      if (!canMove(ids, destination)) {
        return null;
      }
      const current = getOrderedItems();
      const items = current.filter((item) => ids.includes(item.id));
      const next = current.filter((item) => !ids.includes(item.id));
      const index =
        destination.index - items.filter((item) => item.index < destination.index).length;
      next.splice(index, 0, ...items.map((item) => ({ ...item, groupId: destination.groupId })));
      if (
        next.every((item, i) => item.id === current[i].id && item.groupId === current[i].groupId)
      ) {
        return { changed: false, items: next };
      }
      const parameters = { items, destination };
      const keyboard = reason === REASONS.keyboard;
      // Install the proposal before notifying a consumer that may flush the update synchronously.
      pending.current = keyboard
        ? {
            order: next,
            sourceValue: current.find((item) => item.id === sourceId)!.value,
            parameters,
            reason: 'keyboard',
            direction,
          }
        : null;
      const notify = () => notifyOrder(next, parameters, event, reason);
      if (!(propose ? propose(current, next, notify) : notify())) {
        pending.current = null;
        return null;
      }
      if (keyboard) {
        frame.request(reconcile);
      }
      return { changed: true, items: next };
    },
  );
  const requestFocus = useStableCallback(
    (
      order: ListboxSortingItemRecord<Value>[],
      sourceValue: Value,
      parameters: ListboxSortingMove<Value>,
      outcome: 'moved' | 'unchanged' | 'canceled',
    ) => {
      pending.current = {
        order,
        sourceValue,
        parameters,
        outcome,
        reason: 'drag',
        direction: null,
      };
      frame.request(reconcile);
    },
  );
  const setupItem: ListboxSortingContextValue['setupItem'] = useStableCallback(
    (id, element, item) => {
      const record = { element, item };
      records.set(id, record);
      frame.request(reconcile);
      return () => {
        if (records.get(id) === record) {
          records.delete(id);
        }
      };
    },
  );
  const handleKeyDown = useStableCallback((event: React.KeyboardEvent, id: ListboxItemId) => {
    if (
      disabled ||
      event.defaultPrevented ||
      !event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      closest(getTarget(event.nativeEvent) as Element | null, '[role="option"]') !==
        records.get(id)?.element
    ) {
      return;
    }
    const target = getTarget(event.nativeEvent);
    const row = records.get(id)?.element;
    // A control inside the item keeps its own arrow keys.
    if (
      !row ||
      !(target instanceof ownerWindow(row).Element) ||
      isInteractiveElement(target, row)
    ) {
      return;
    }
    const horizontal = store.state.orientation === 'horizontal';
    const backward = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const previousKey = horizontal ? backward : 'ArrowUp';
    const nextKey = horizontal ? forward : 'ArrowDown';
    if (event.key !== previousKey && event.key !== nextKey) {
      return;
    }
    event.preventDefault();
    const ids = getItemIds(id);
    const ordered = getOrderedItems();
    const moving = ordered.filter((item) => ids.includes(item.id));
    const arrow = event.key.slice('Arrow'.length).toLowerCase() as ListboxSortingDirection;
    const announceBlocked = (items: ListboxSortingItemRecord<Value>[]) =>
      announce(
        {
          items: items.map(toSortingItem),
          destination: null,
          reason: 'keyboard',
          outcome: 'blocked',
          direction: arrow,
        },
        `Can't move ${getLabel(items)} further ${arrow}.`,
      );
    if (!moving.length) {
      const source = ordered.find((item) => item.id === id);
      if (source) {
        announceBlocked([source]);
      }
      return;
    }
    // A pointer can drop before or after an enabled item, so the keyboard
    // reaches the same slots: it jumps over disabled items in one step.
    let destination: ListboxReorderDestination | null = null;
    if (event.key === previousKey) {
      for (let index = moving[0].index - 1; index >= 0 && !destination; index -= 1) {
        const item = ordered[index];
        const before = ordered[index - 1];
        if (!item.disabled) {
          destination = { index: item.index, groupId: item.groupId };
        } else if (before && !before.disabled) {
          destination = { index: before.index + 1, groupId: before.groupId };
        }
      }
    } else {
      const last = moving[moving.length - 1].index;
      for (let index = last + 1; index < ordered.length && !destination; index += 1) {
        const item = ordered[index];
        const after = ordered[index + 1];
        if (!item.disabled) {
          destination = { index: item.index + 1, groupId: item.groupId };
        } else if (after && !after.disabled) {
          destination = { index: after.index, groupId: after.groupId };
        }
      }
    }
    if (!destination || !move(ids, destination, event.nativeEvent, id, REASONS.keyboard, arrow)) {
      announceBlocked(moving);
    }
  });
  return React.useMemo(
    () => ({
      disabled,
      isItemReorderable,
      store,
      records,
      announcement,
      clearAnnouncement,
      setupItem,
      handleKeyDown,
      getOrderedItems,
      getItemIds,
      isDisabled,
      canMove,
      move,
      notifyOrder,
      reconcile,
      scheduleReconcile,
      requestFocus,
    }),
    [
      disabled,
      isItemReorderable,
      store,
      records,
      announcement,
      clearAnnouncement,
      setupItem,
      handleKeyDown,
      getOrderedItems,
      getItemIds,
      isDisabled,
      canMove,
      move,
      notifyOrder,
      reconcile,
      scheduleReconcile,
      requestFocus,
    ],
  );
}
