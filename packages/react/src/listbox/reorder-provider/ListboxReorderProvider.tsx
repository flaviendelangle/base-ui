'use client';
import * as React from 'react';
import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useIsoLayoutEffect } from '@base-ui/utils/useIsoLayoutEffect';
import { useAnimationFrame } from '@base-ui/utils/useAnimationFrame';
import { visuallyHidden } from '@base-ui/utils/visuallyHidden';
import { getListboxDropDestination } from '../sorting/dropPosition';
import {
  SortableDropProvider,
  SortableDropTarget,
  getPayloadCollectionId,
  isSameDropPosition,
  omitDragRecords,
} from '../../internals/sorting/SortableDropProvider';
import type { ExternalDropTargetProps } from '../../internals/sorting/SortableDropProvider';
import { Draggable } from '../../draggable';
import { matchesSortingOrder, restoreSortingOrder } from '../../internals/sorting/sortingOrder';
import { SortingTransaction } from '../../internals/sorting/SortingTransaction';
import { REASONS } from '../../internals/reasons';
import { useDirection } from '../../internals/direction-context';
import type { BaseUIGenericEventDetails } from '../../internals/createBaseUIEventDetails';
import type { ListboxItemId } from '../utils/ListboxItemId';
import type { ListboxItemDraggableProps } from '../item/ListboxItem';
import type { ListboxStore } from '../store';
import { ListboxRootFeatureProvider } from '../root/ListboxRootFeatures';
import type { ListboxRootFeature } from '../root/ListboxRootFeatures';
import { ListboxSortingContext, ListboxSortableContext } from '../sorting/ListboxSortingContext';
import type {
  ListboxSortableRenderRow,
  ListboxSortingItemRecord,
} from '../sorting/ListboxSortingContext';
import { isSameValue, useListboxSorting } from '../sorting/useListboxSorting';
import type { ListboxReorderDropPosition, ListboxReorderParameters } from '../sorting/types';
import type { ListboxDraggedItems } from './getListboxDraggedItems';
import { getListboxDraggedItems, setListboxDraggedItems } from './getListboxDraggedItems';

/**
 * The payload of a reorderable row. On a drag source, it identifies the row the drag started
 * on. Pass the source to `Listbox.getDraggedItems()` for every dragged item.
 */
export interface ListboxReorderProviderDragPayload {
  /** The ID of the row. On a drag source, the item the drag started on. */
  itemId: ListboxItemId;
  /** Opaque identity of the collection that owns this drag. */
  collectionId: object;
}

export interface ListboxReorderProviderPositionContext<Value = any> {
  /** The value of the row under the pointer. */
  item: Value;
  itemId: ListboxItemId;
  /** The zero-based index across the entire list, including all groups, before this drop. */
  index: number;
  /** The ID of the item's group, or null when it isn't in a group. */
  groupId: string | null;
  /**
   * Returns where the pointer is within the row, as a fraction of its width and height.
   * The same as `target.getLocalPoint()`.
   */
  getLocalPoint: () => Draggable.Target.LocalPoint;
  /** The IDs of the dragged items, in list order. */
  itemIds: ListboxItemId[];
  /** The values of the dragged items, captured when the drag started. */
  items: Value[];
  /** The drop target record of the row under the pointer. */
  target: Draggable.Target.Record<ListboxReorderProviderDragPayload>;
  /** The drag source. */
  source: Draggable.Root.Record<ListboxReorderProviderDragPayload>;
}

/** The event details passed to `onReorderEnd`. `reason` is the reason the drag ended. */
export type ListboxReorderProviderReorderEndEventDetails = BaseUIGenericEventDetails<
  Draggable.Root.MoveEndEventReason,
  Pick<Draggable.Root.MoveEndEventDetails, 'location'> & {
    /** The IDs of the items that were dragged. */
    itemIds: ListboxItemId[];
    /**
     * How the reorder ended:
     * - `'moved'`: the items moved, including onto another listbox or drop target.
     * - `'unchanged'`: the items are back where they started.
     * - `'canceled'`: the reorder was canceled or rolled back. The drag was canceled, it was
     *   released where the items can't move, or `onItemsReorder` canceled the move.
     */
    outcome: ListboxReorderProviderReorderOutcome;
  }
>;

export type ListboxReorderProviderReorderOutcome = 'moved' | 'unchanged' | 'canceled';

export type ListboxReorderProviderReorderEndEventReason =
  ListboxReorderProviderReorderEndEventDetails['reason'];

/** The event details passed to `onDropPositionChange`: why the drop targets under the pointer changed. */
export type ListboxReorderProviderDropPositionChangeEventDetails = BaseUIGenericEventDetails<
  Draggable.Root.TargetChangeEventReason,
  Pick<Draggable.Root.TargetChangeEventDetails, 'location'>
>;

export type ListboxReorderProviderDropPositionChangeEventReason =
  ListboxReorderProviderDropPositionChangeEventDetails['reason'];

export interface ListboxReorderProviderProps<Value = any> extends ListboxReorderParameters<Value> {
  children?: React.ReactNode;
  /**
   * Resolves pointer placement. Returning null disallows dropping at this position.
   * By default, the first half of a row drops before it, and the second half after it.
   * Doesn't run for disabled rows.
   */
  getDropPosition?:
    | ((
        context: ListboxReorderProvider.PositionContext<Value>,
      ) => ListboxReorderDropPosition['placement'] | ListboxReorderDropPosition | null)
    | undefined;
  /**
   * Event handler called when pointer placement changes.
   * Receives null when an existing placement is cleared.
   */
  onDropPositionChange?:
    | ((
        position: ListboxReorderDropPosition | null,
        eventDetails: ListboxReorderProvider.DropPositionChangeEventDetails,
      ) => void)
    | undefined;
  /**
   * When pointer reordering updates the items. Live moves are restored on cancellation
   * unless an external reorder conflicts with the drag.
   * @default 'drop'
   */
  reorderOn?: 'drop' | 'move' | undefined;
  /** An explicit kind for integrating reordering with external drag sources and targets. */
  kind?: Draggable.Kind<ListboxReorderProvider.DragPayload> | undefined;
  /**
   * Event handler called once when pointer reordering ends, after the final move or rollback
   * is proposed. `eventDetails.itemIds` lists the dragged items, and
   * `eventDetails.outcome` tells whether they moved.
   */
  onReorderEnd?:
    ((eventDetails: ListboxReorderProvider.ReorderEndEventDetails) => void) | undefined;
}

/**
 * Enables keyboard and pointer reordering in the listbox it wraps, with automatic item registration.
 * Provides drop placement and cancellation for live reordering.
 * Reordering is unavailable while the Listbox is disabled.
 * Renders a visually hidden announcement region inside the listbox.
 *
 * Documentation: [Base UI Listbox](https://base-ui.com/react/components/listbox)
 */
export function ListboxReorderProvider<Value = any>(props: ListboxReorderProvider.Props<Value>) {
  const {
    children,
    disabled,
    onItemsReorder,
    canMoveItems,
    isItemReorderable,
    getAnnouncement,
    getDropPosition,
    onDropPositionChange,
    reorderOn,
    kind,
    onReorderEnd,
  } = props;
  const feature = React.useMemo(
    (): ListboxRootFeature => ({
      name: 'ReorderProvider',
      render: (rootChildren) => (
        <ListboxPointerSorting
          disabled={disabled}
          onItemsReorder={onItemsReorder}
          canMoveItems={canMoveItems}
          isItemReorderable={isItemReorderable}
          getAnnouncement={getAnnouncement}
          getDropPosition={getDropPosition}
          onDropPositionChange={onDropPositionChange}
          reorderOn={reorderOn}
          kind={kind}
          onReorderEnd={onReorderEnd}
        >
          {rootChildren}
        </ListboxPointerSorting>
      ),
    }),
    [
      disabled,
      onItemsReorder,
      canMoveItems,
      isItemReorderable,
      getAnnouncement,
      getDropPosition,
      onDropPositionChange,
      reorderOn,
      kind,
      onReorderEnd,
    ],
  );
  return <ListboxRootFeatureProvider feature={feature}>{children}</ListboxRootFeatureProvider>;
}

/** The reordering of `Listbox.ReorderProvider`, rendered inside the root it wraps. */
function ListboxPointerSorting<Value>(props: ListboxReorderProvider.Props<Value>) {
  const {
    children,
    reorderOn = 'drop',
    getDropPosition,
    onDropPositionChange,
    onReorderEnd,
  } = props;
  const sorting = useListboxSorting(props);
  const { store, disabled: sortingDisabled, getItemIds, getOrderedItems } = sorting;
  const direction = useDirection();
  const [localKind] = React.useState(() =>
    Draggable.createKind<ListboxReorderProviderDragPayload>('listbox-sort'),
  );
  const kind = props.kind ?? localKind;
  const externalCompletion = React.useRef(false);
  const [transaction] = React.useState(
    () => new SortingTransaction<ListboxSortingItemRecord<Value>[]>(),
  );
  const lastMovePosition = React.useRef<ListboxReorderDropPosition | null>(null);
  const lastEvent = React.useRef<Event | null>(null);
  // The source of the drag in progress, which every callback of the drag shares.
  const activeSource =
    React.useRef<Draggable.Root.Record<ListboxReorderProviderDragPayload> | null>(null);
  const focusFrame = useAnimationFrame();
  const reconcileFrame = useAnimationFrame();

  // The rendered records of the dragged items. A dragged row that remounts, for example in
  // another group, gets another ID, so they are found by value.
  const getSourceItems = useStableCallback((dragged: ListboxDraggedItems<Value>) =>
    getOrderedItems().filter((item) =>
      dragged.items.some((value) => isSameValue(item.value, value)),
    ),
  );
  const sameItem = useStableCallback(
    (a: ListboxSortingItemRecord<Value>, b: ListboxSortingItemRecord<Value>) =>
      isSameValue(a.value, b.value),
  );
  const matchesOrder = useStableCallback((order: ListboxSortingItemRecord<Value>[]) =>
    matchesSortingOrder(groupSortingItems(getOrderedItems()), groupSortingItems(order), sameItem),
  );
  const getDestination = useStableCallback((next: ListboxReorderDropPosition) =>
    getListboxDropDestination(getOrderedItems(), next),
  );
  const resolve = useStableCallback(
    (
      target: Draggable.Target.Record<ListboxReorderProviderDragPayload> | null,
      source: Draggable.Root.Record<ListboxReorderProviderDragPayload>,
    ): ListboxReorderDropPosition | null => {
      if (!target || source.payload.collectionId !== store || sorting.disabled) {
        return null;
      }
      const dragged = getListboxDraggedItems<Value>(source);
      const sourceIds = getSourceItems(dragged).map((item) => item.id);
      const id = target.payload.itemId;
      const item = getOrderedItems().find((entry) => entry.id === id);
      if (!item || item.disabled || sourceIds.includes(id)) {
        return null;
      }
      const point = target.getLocalPoint();
      const horizontalCoordinate = direction === 'rtl' ? 1 - point.x : point.x;
      const coordinate = store.state.orientation === 'horizontal' ? horizontalCoordinate : point.y;
      const defaultPlacement = coordinate < 0.5 ? 'before' : 'after';
      const resolved = getDropPosition
        ? getDropPosition({
            item: item.value,
            itemId: id,
            index: item.index,
            groupId: item.groupId,
            getLocalPoint: target.getLocalPoint,
            itemIds: dragged.itemIds,
            items: dragged.items,
            target,
            source,
          })
        : defaultPlacement;
      if (!resolved) {
        return null;
      }
      const next = typeof resolved === 'string' ? { itemId: id, placement: resolved } : resolved;
      const destination = getDestination(next);
      return destination &&
        !sourceIds.includes(next.itemId) &&
        sourceIds.length === dragged.items.length &&
        sorting.canMove(sourceIds, destination)
        ? next
        : null;
    },
  );
  const setPosition = useStableCallback(
    (
      next: ListboxReorderDropPosition | null,
      eventDetails: ListboxReorderProviderDropPositionChangeEventDetails,
    ) => {
      if (isSameDropPosition(store.state.sortingDropPosition, next)) {
        return;
      }
      store.set('sortingDropPosition', next);
      onDropPositionChange?.(next, eventDetails);
    },
  );
  const rollback = useStableCallback(() => {
    const source = activeSource.current;
    if (!source || !lastEvent.current) {
      return undefined;
    }
    const event = lastEvent.current;
    return transaction.rollback(matchesOrder, (snapshot, awaitingProposal) => {
      const current = getOrderedItems();
      const groups = new Map(
        Array.from(
          store.state.listElement?.querySelectorAll<HTMLElement>('[role="group"]') ?? [],
        ).map((element) => [element.id, element]),
      );
      const currentOrder = groupSortingItems(current);
      // Empty groups can receive their original items during rollback.
      for (const groupId of [null, ...groups.keys()]) {
        if (!currentOrder.has(groupId)) {
          currentOrder.set(groupId, []);
        }
      }
      const restored = restoreSortingOrder(currentOrder, groupSortingItems(snapshot), sameItem);
      const next = Array.from(restored, ([groupId, items]) =>
        items.map((item) => (item.groupId === groupId ? item : { ...item, groupId })),
      ).flat();
      // Group order is owned by the DOM, including groups inserted during the drag.
      next.sort((a, b) => {
        if (a.groupId === b.groupId) {
          return 0;
        }
        const aElement = groups.get(a.groupId ?? '') ?? sorting.records.get(a.id)?.element;
        const bElement = groups.get(b.groupId ?? '') ?? sorting.records.get(b.id)?.element;
        if (!aElement || !bElement) {
          return 0;
        }
        // eslint-disable-next-line no-bitwise
        return aElement.compareDocumentPosition(bElement) & 4 ? -1 : 1;
      });
      const sourceIds = getSourceItems(getListboxDraggedItems<Value>(source)).map(
        (item) => item.id,
      );
      if (
        awaitingProposal ||
        !next.every((item, i) => item.id === current[i].id && item.groupId === current[i].groupId)
      ) {
        // Supersede a queued live proposal even if the rendered order is already restored.
        const accepted = sorting.notifyOrder(
          next,
          {
            items: current.filter((item) => sourceIds.includes(item.id)),
            destination: {
              index: next.findIndex((item) => sourceIds.includes(item.id)),
              groupId: next.find((item) => sourceIds.includes(item.id))?.groupId ?? null,
            },
          },
          event,
          REASONS.drag,
        );
        return accepted ? next : current;
      }
      return current;
    });
  });
  const endDrag = useStableCallback(() => {
    transaction.reset();
    activeSource.current = null;
    lastMovePosition.current = null;
    store.update({ dragActiveItemIds: null, sortingDropPosition: null });
  });
  useIsoLayoutEffect(
    () => () => {
      rollback();
      endDrag();
      store.context.pointerHighlightSuppressed = false;
    },
    [rollback, endDrag, store],
  );

  const renderItem = React.useCallback(
    (
      element: React.ReactElement,
      row: ListboxSortableRenderRow,
      draggableProps: ListboxItemDraggableProps | undefined,
      external?: ExternalDropTargetProps,
    ) => (
      <ListboxSortableRowPayload id={row.itemId} store={store}>
        {(payload) => (
          <Draggable.Root
            {...draggableProps}
            kind={kind}
            payload={payload}
            // Lets the settling preview find the row again when the drop remounts it,
            // for example in another list or group.
            previewKey={draggableProps?.previewKey ?? getPreviewKey(row.value)}
            // An item that `isItemReorderable` rejects stays in place.
            disabled={
              row.disabled || sortingDisabled || !row.reorderable || draggableProps?.disabled
            }
            onBeforeMoveStart={(eventDetails) => {
              draggableProps?.onBeforeMoveStart?.(eventDetails);
              if (eventDetails.isCanceled) {
                return;
              }
              const itemIds = getItemIds(row.itemId);
              if (itemIds.length === 0) {
                eventDetails.cancel();
                return;
              }
              // Capture the moved items at pickup, before targets and the preview read them.
              const items = getOrderedItems()
                .filter((item) => itemIds.includes(item.id))
                .map((item) => item.value);
              setListboxDraggedItems(eventDetails.source, { itemIds, items });
            }}
            collision={false}
            onMoveEnd={(eventDetails) => {
              // The source's own row is a target of this listbox too.
              const target = eventDetails.target;
              if (
                target &&
                target.element !== eventDetails.source.element &&
                getPayloadCollectionId(target.payload) !== store
              ) {
                externalCompletion.current = true;
                lastEvent.current = eventDetails.event;
                rollback();
                transaction.reset();
              }
              draggableProps?.onMoveEnd?.(eventDetails);
            }}
          >
            <SortableDropTarget
              payload={payload}
              external={external}
              snap={draggableProps?.snap}
              element={
                <Draggable.Trigger render={element} data-disabled={row.disabled ? '' : undefined} />
              }
            />
          </Draggable.Root>
        )}
      </ListboxSortableRowPayload>
    ),
    [kind, sortingDisabled, getItemIds, getOrderedItems, store, rollback, transaction],
  );
  const reconcile = useStableCallback(() => {
    sorting.reconcile();
    const source = activeSource.current;
    if (!source) {
      return;
    }
    // A dragged row that remounts gets another ID. Keep the drag's items and the moving
    // state on the rows that render them now.
    const dragged = getListboxDraggedItems<Value>(source);
    const ids = getSourceItems(dragged).map((item) => item.id);
    if (ids.length === dragged.itemIds.length && ids.some((id) => !dragged.itemIds.includes(id))) {
      setListboxDraggedItems(source, { itemIds: ids, items: dragged.items });
    }
    const activeIds = store.state.dragActiveItemIds;
    if (activeIds?.size !== ids.length || ids.some((id) => !activeIds?.has(id))) {
      store.set('dragActiveItemIds', new Set(ids));
    }
  });
  const scheduleReconcile = useStableCallback(() => reconcileFrame.request(reconcile));
  const context = React.useMemo(
    () => ({ ...sorting, scheduleReconcile }),
    [sorting, scheduleReconcile],
  );
  const sortable = React.useMemo(() => ({ renderItem }), [renderItem]);
  return (
    <ListboxSortingContext.Provider value={context}>
      <Draggable.Provider>
        <SortableDropProvider
          collectionId={store}
          kind={kind}
          disabled={sorting.disabled}
          isTargetDisabled={(target) =>
            !sorting.records.has(target.itemId) ||
            !!sorting.records.get(target.itemId)?.item.current.disabled
          }
          onMoveStart={(eventDetails) => {
            const { source } = eventDetails;
            focusFrame.cancel();
            sorting.clearAnnouncement();
            externalCompletion.current = false;
            transaction.reset();
            lastMovePosition.current = null;
            activeSource.current = source;
            store.set('dragActiveItemIds', new Set(getListboxDraggedItems(source).itemIds));
            store.context.pointerHighlightSuppressed = true;
          }}
          onCollisionChange={(eventDetails) => {
            const { source } = eventDetails;
            const next = resolve(eventDetails.target, source);
            const previous = store.state.sortingDropPosition;
            setPosition(next, omitDragRecords(eventDetails));
            lastEvent.current = eventDetails.event;
            if (
              reorderOn === 'move' &&
              transaction.hasExpectedOrder(matchesOrder) &&
              next &&
              !isSameDropPosition(previous, next)
            ) {
              const destination = getDestination(next);
              if (destination) {
                const result = sorting.move(
                  getSourceItems(getListboxDraggedItems<Value>(source)).map((item) => item.id),
                  destination,
                  eventDetails.event,
                  undefined,
                  REASONS.drag,
                  null,
                  (current, order, notify) => transaction.propose(current, order, notify),
                );
                if (result?.changed) {
                  lastMovePosition.current = next;
                }
              }
            }
          }}
          onMoveEnd={(eventDetails) => {
            const { source, target } = eventDetails;
            const dragged = getListboxDraggedItems<Value>(source);
            lastEvent.current = eventDetails.event;
            const { canceled: dragCanceled, ...details } = omitDragRecords(eventDetails);
            const finishDrag = () => {
              setPosition(null, details);
              endDrag();
              focusFrame.request(() => {
                store.context.pointerHighlightSuppressed = false;
              });
            };
            if (externalCompletion.current) {
              externalCompletion.current = false;
              finishDrag();
              onReorderEnd?.({ ...details, itemIds: dragged.itemIds, outcome: 'moved' });
              return;
            }
            const next = resolve(target, source);
            const sourceIds = getSourceItems(dragged).map((item) => item.id);
            // After a live move the pointer can be over the source itself, which drops
            // on its own slot.
            const onSource =
              eventDetails.location.current.targets[0]?.element === source.element ||
              (target?.payload.collectionId === store && sourceIds.includes(target.payload.itemId));
            const lastDestination =
              lastMovePosition.current && getDestination(lastMovePosition.current);
            const canKeepLiveMove =
              reorderOn === 'move' &&
              transaction.hasMoved &&
              onSource &&
              lastDestination &&
              sourceIds.length === dragged.items.length &&
              sorting.canMove(sourceIds, lastDestination);
            let movedByDrop = false;
            let focusOrder = getOrderedItems();
            let canceled =
              dragCanceled ||
              !transaction.hasExpectedOrder(matchesOrder) ||
              (!next && !canKeepLiveMove);
            if (!canceled && next) {
              const destination = getDestination(next);
              const result =
                destination && sorting.move(sourceIds, destination, eventDetails.event);
              canceled = !result;
              if (result) {
                movedByDrop = result.changed;
                focusOrder = result.items;
              }
            }
            // Live moves, and the drop after them, can bring the items back to where they started.
            const finalOrder = groupSortingItems(focusOrder);
            const changed = transaction.hasMoved
              ? !transaction.hasOriginalOrder((original) =>
                  matchesSortingOrder(finalOrder, groupSortingItems(original), sameItem),
                )
              : movedByDrop;
            if (canceled) {
              focusOrder = rollback() ?? focusOrder;
            }
            finishDrag();
            const finalItems = focusOrder.filter((item) =>
              dragged.items.some((value) => isSameValue(item.value, value)),
            );
            let outcome: ListboxReorderProviderReorderOutcome = changed ? 'moved' : 'unchanged';
            if (canceled) {
              outcome = 'canceled';
            }
            // Focus returns to the item the drag started on.
            const sourceValue =
              sorting.records.get(source.payload.itemId)?.item.current.value ?? dragged.items[0];
            sorting.requestFocus(
              focusOrder,
              sourceValue,
              {
                items: finalItems,
                destination: {
                  index: focusOrder.indexOf(finalItems[0]),
                  groupId: finalItems[0]?.groupId ?? null,
                },
              },
              outcome,
            );
            onReorderEnd?.({ ...details, itemIds: dragged.itemIds, outcome });
          }}
        >
          <ListboxSortableContext.Provider value={sortable}>
            {children}
          </ListboxSortableContext.Provider>
        </SortableDropProvider>
      </Draggable.Provider>
      <span role="status" aria-live="polite" aria-atomic="true" style={visuallyHidden}>
        {sorting.announcement}
      </span>
    </ListboxSortingContext.Provider>
  );
}

export interface ListboxReorderProviderState {}

export namespace ListboxReorderProvider {
  export type State = ListboxReorderProviderState;
  export type Props<Value = any> = ListboxReorderProviderProps<Value>;
  export type DragPayload = ListboxReorderProviderDragPayload;
  export type PositionContext<Value = any> = ListboxReorderProviderPositionContext<Value>;
  export type DropPositionChangeEventDetails = ListboxReorderProviderDropPositionChangeEventDetails;
  export type DropPositionChangeEventReason = ListboxReorderProviderDropPositionChangeEventReason;
  export type ReorderEndEventDetails = ListboxReorderProviderReorderEndEventDetails;
  export type ReorderEndEventReason = ListboxReorderProviderReorderEndEventReason;
  export type ReorderOutcome = ListboxReorderProviderReorderOutcome;
}

/**
 * Keeps a row's payload stable across renders, so a row that re-renders during a drag
 * doesn't republish the drag to `useActiveDrag()` readers.
 */
function ListboxSortableRowPayload(props: {
  id: ListboxItemId;
  store: ListboxStore;
  children: (payload: ListboxReorderProviderDragPayload) => React.ReactElement;
}) {
  const { id, store, children } = props;
  const payload = React.useMemo(
    (): ListboxReorderProviderDragPayload => ({ itemId: id, collectionId: store }),
    [id, store],
  );
  return children(payload);
}

function getPreviewKey(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' ? value : undefined;
}

function groupSortingItems<Value>(items: readonly ListboxSortingItemRecord<Value>[]) {
  const groups = new Map<string | null, ListboxSortingItemRecord<Value>[]>();
  for (const item of items) {
    const siblings = groups.get(item.groupId);
    if (siblings) {
      siblings.push(item);
    } else {
      groups.set(item.groupId, [item]);
    }
  }
  return groups;
}
