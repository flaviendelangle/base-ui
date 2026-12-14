import type { Draggable } from '@base-ui/react/draggable';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import { expectType } from '#test-utils';

interface Fruit {
  name: string;
}

// A source with drag data, as drag events and `useActiveDrag()` return it.
declare const source: Draggable.Root.Record<Listbox.ReorderProvider.DragPayload, number>;
const dragged = Listbox.getDraggedItems<Fruit>(source);
expectType<Listbox.DraggedItems<Fruit>, typeof dragged>(dragged);
expectType<Listbox.ItemId[], typeof dragged.itemIds>(dragged.itemIds);

declare const textSource: Draggable.Root.Record<string>;
// @ts-expect-error The source must carry a Listbox drag payload.
Listbox.getDraggedItems(textSource);
