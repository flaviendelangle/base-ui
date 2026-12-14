import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { screen } from '@mui/internal-test-utils';
import { createRenderer } from '#test-utils';
import { Draggable } from '@base-ui/react/draggable';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import { cancel, dragEnter, drop, flushRaf, lift, setupDragEngineTests } from '../../../test/dnd';

setupDragEngineTests();

type ListboxDragSource = Draggable.Root.Record<Listbox.ReorderProvider.DragPayload>;

const kind = Draggable.createKind<Listbox.ReorderProvider.DragPayload>('fruits');

function setItemRects() {
  screen.getAllByRole('option').forEach((item, index) => {
    item.getBoundingClientRect = () => new DOMRect(0, index * 100, 100, 100);
  });
}

function Fixture(props: {
  onDraggableDrop?: (
    eventDetails: Draggable.Target.DropEventDetails<ListboxDragSource['payload']>,
  ) => void;
  children?: React.ReactNode;
}) {
  return (
    <Draggable.Provider>
      <Listbox.ReorderProvider kind={kind} onItemsReorder={() => {}}>
        <Listbox.Root multiple="opt-in" defaultValue={['a', 'b']}>
          <Listbox.List>
            {['a', 'b', 'c'].map((value) => (
              <Listbox.Item key={value} value={value}>
                {value}
              </Listbox.Item>
            ))}
          </Listbox.List>
        </Listbox.Root>
      </Listbox.ReorderProvider>
      <Draggable.Target
        accept={kind}
        data-testid="archive"
        onDraggableDrop={props.onDraggableDrop}
      />
      {props.children}
    </Draggable.Provider>
  );
}

describe('Listbox.getDraggedItems', () => {
  const { render } = createRenderer();

  it('returns the items of the drag a source belongs to after another drag starts', async () => {
    const dropped: ListboxDragSource[] = [];
    await render(<Fixture onDraggableDrop={(eventDetails) => dropped.push(eventDetails.source)} />);
    setItemRects();
    const archive = screen.getByTestId('archive');

    // `a` is selected, so the drag carries the selection.
    await lift(screen.getByRole('option', { name: 'a' }), { clientY: 25 });
    await dragEnter(archive);
    drop(archive);
    await flushRaf();
    expect(dropped).toHaveLength(1);

    // `c` isn't selected, so this drag carries `c` alone.
    await lift(screen.getByRole('option', { name: 'c' }), { clientY: 225 });
    expect(Listbox.getDraggedItems(dropped[0])).toEqual({
      itemIds: [expect.any(String), expect.any(String)],
      items: ['a', 'b'],
    });
    cancel();
  });

  it('reads the drag in progress from a useActiveDrag() source', async () => {
    function DraggedItems() {
      const source = Draggable.useActiveDrag(kind);
      return (
        <output data-testid="dragged">
          {source ? Listbox.getDraggedItems(source).items.join(',') : ''}
        </output>
      );
    }
    await render(
      <Fixture>
        <DraggedItems />
      </Fixture>,
    );
    setItemRects();
    expect(screen.getByTestId('dragged').textContent).toBe('');

    await lift(screen.getByRole('option', { name: 'a' }), { clientY: 25 });
    expect(screen.getByTestId('dragged').textContent).toBe('a,b');
    cancel();
  });

  it('returns the item ID alone for a source that no listbox picked up', async () => {
    let dragged: Listbox.DraggedItems | null = null;
    await render(
      <Draggable.Provider>
        <Draggable.Root kind={kind} payload={{ itemId: 'foreign', collectionId: {} }}>
          <Draggable.Trigger data-testid="source">Foreign</Draggable.Trigger>
        </Draggable.Root>
        <Draggable.Target
          accept={kind}
          data-testid="archive"
          onDraggableDrop={(eventDetails) => {
            dragged = Listbox.getDraggedItems(eventDetails.source);
          }}
        />
      </Draggable.Provider>,
    );
    const archive = screen.getByTestId('archive');

    await lift(screen.getByTestId('source'));
    await dragEnter(archive);
    drop(archive);
    await flushRaf();
    expect(dragged).toEqual({ itemIds: ['foreign'], items: [] });
  });
});
