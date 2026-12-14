import * as React from 'react';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import { expectType } from '#test-utils';

<Listbox.ReorderProvider<string>
  onItemsReorder={() => {}}
  getDropPosition={({ items, source, target }) => {
    expectType<string[], typeof items>(items);
    const dragged = Listbox.getDraggedItems<string>(source);
    expectType<string[], typeof dragged.items>(dragged.items);
    // @ts-expect-error Sorting callbacks expose the drag source record, not only its payload.
    source.items;
    expectType<Listbox.ItemId, typeof target.payload.itemId>(target.payload.itemId);
    return 'before';
  }}
  onReorderEnd={(eventDetails) => {
    expectType<Listbox.ItemId[], typeof eventDetails.itemIds>(eventDetails.itemIds);
    expectType<'moved' | 'unchanged' | 'canceled', typeof eventDetails.outcome>(
      eventDetails.outcome,
    );
  }}
/>;

<Listbox.KeyboardReorderProvider<string>
  onItemsReorder={() => {}}
  canMoveItems={({ items }) => {
    // @ts-expect-error Disabled state is internal, not public movement metadata.
    items[0].disabled;
    return true;
  }}
/>;

// @ts-expect-error `onItemsReorder` is required.
<Listbox.ReorderProvider />;

// @ts-expect-error `onItemsReorder` is required.
<Listbox.KeyboardReorderProvider />;
