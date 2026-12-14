'use client';
import * as React from 'react';
import { Draggable } from '../../draggable';
import { useRenderElement } from '../../internals/useRenderElement';
import { useListboxSortablePart } from '../sorting/ListboxSortingContext';

const MIRROR_STATE = { disabled: true };

/**
 * Limits pointer reordering to this handle. Render inside a reorderable item.
 * Renders a `<span>` element.
 *
 * Documentation: [Base UI Listbox](https://base-ui.com/react/components/listbox)
 */
export const ListboxReorderHandle = React.forwardRef(function ListboxReorderHandle(
  props: ListboxReorderHandle.Props,
  ref: React.ForwardedRef<HTMLSpanElement>,
) {
  const { mirror } = useListboxSortablePart('ReorderHandle');
  // A copy of the row renders an inert handle.
  const element = useRenderElement('span', props, {
    state: MIRROR_STATE,
    ref,
    enabled: mirror,
  });
  if (mirror) {
    return element;
  }
  return <Draggable.Handle {...props} ref={ref} />;
});

export interface ListboxReorderHandleProps extends Draggable.Handle.Props {}

export interface ListboxReorderHandleState extends Draggable.Handle.State {}

export namespace ListboxReorderHandle {
  export type Props = ListboxReorderHandleProps;
  export type State = ListboxReorderHandleState;
}
