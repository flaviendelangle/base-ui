'use client';
import * as React from 'react';
import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { useIsoLayoutEffect } from '@base-ui/utils/useIsoLayoutEffect';
import type { useListboxRootContext } from '../root/ListboxRootContext';
import type { ListboxSortingItemRecord } from './ListboxSortingContext';
import type { ListboxItemId } from '../utils/ListboxItemId';

type Store = ReturnType<typeof useListboxRootContext>;
type Item = ListboxSortingItemRecord<unknown>;
const collections = new WeakMap<object, Map<ListboxItemId, () => Item>>();

/** The rendered items of a listbox, by ID. The store identifies the listbox. */
export function getListboxDropItems(store: object) {
  let records = collections.get(store);
  if (!records) {
    records = new Map();
    collections.set(store, records);
  }
  return records;
}

export function useListboxDropItem(
  store: Store,
  item: Omit<Item, 'id'> & { id: ListboxItemId | undefined },
) {
  const records = React.useMemo(() => getListboxDropItems(store), [store]);
  const readItem = useStableCallback((): Item => ({ ...item, id: item.id! }));
  useIsoLayoutEffect(() => {
    if (item.id === undefined || item.index < 0) {
      return undefined;
    }
    const id = item.id;
    records.set(id, readItem);
    return () => {
      records.delete(id);
    };
  }, [item.id, item.index, records, readItem]);
}
