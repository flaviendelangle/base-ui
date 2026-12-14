import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { act, screen } from '@mui/internal-test-utils';
import { createRenderer } from '#test-utils';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import { cancel, drop, flushRaf, lift, setupDragEngineTests } from '../../../test/dnd';

setupDragEngineTests();

function setItemRects() {
  screen.getAllByRole('option').forEach((item, index) => {
    item.getBoundingClientRect = () => new DOMRect(0, index * 100, 100, 100);
  });
}

function getDragPreview(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-drag-preview]');
}

function Fixture(props: { preview: React.ReactNode }) {
  const [items, setItems] = React.useState(['a', 'b', 'c']);
  return (
    <Listbox.ReorderProvider onItemsReorder={setItems}>
      <Listbox.Root multiple="opt-in" defaultValue={['a', 'b']}>
        <Listbox.List>
          {items.map((value) => (
            <Listbox.Item key={value} value={value}>
              {value}
              {props.preview}
            </Listbox.Item>
          ))}
        </Listbox.List>
      </Listbox.Root>
    </Listbox.ReorderProvider>
  );
}

describe('<Listbox.ReorderPreview />', () => {
  const { render } = createRenderer();

  it('shows no preview without the part', async () => {
    await render(<Fixture preview={null} />);
    setItemRects();
    await lift(screen.getByRole('option', { name: 'c' }), { clientY: 225 });

    expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-dragging');
    expect(getDragPreview()).toBe(null);
    cancel();
  });

  it('renders the item again without children', async () => {
    await render(<Fixture preview={<Listbox.ReorderPreview />} />);
    setItemRects();
    await lift(screen.getByRole('option', { name: 'c' }), { clientY: 225 });

    const preview = getDragPreview()!;
    expect(preview).toHaveAttribute('role', 'option');
    expect(preview).toHaveTextContent('c');
    cancel();
  });

  it('passes the dragged items to its function children', async () => {
    await render(
      <Fixture
        preview={
          <Listbox.ReorderPreview>
            {({ itemIds, items }) => `${itemIds.length}: ${items.join(',')}`}
          </Listbox.ReorderPreview>
        }
      />,
    );
    setItemRects();
    // `a` is selected, so the drag carries the selection.
    await lift(screen.getByRole('option', { name: 'a' }), { clientY: 25 });

    expect(getDragPreview()).toHaveTextContent('2: a,b');
    cancel();
  });

  it('keeps showing the dragged items while the preview settles after the drop', async () => {
    await render(
      <Fixture
        preview={<Listbox.ReorderPreview>{({ items }) => items.join(',')}</Listbox.ReorderPreview>}
      />,
    );
    setItemRects();
    await lift(screen.getByRole('option', { name: 'c' }), { clientY: 225 });
    drop(screen.getByRole('option', { name: 'a' }), { clientY: 10 });

    // The drag ended, and the preview settles on the next frame.
    expect(screen.getByRole('option', { name: 'c' })).toHaveAttribute('data-settling');
    expect(getDragPreview()).toHaveTextContent('c');

    await flushRaf();
    expect(getDragPreview()).toBe(null);
  });

  it('keeps the settling items when another item is picked up before the preview settles', async () => {
    await render(
      <Fixture
        preview={<Listbox.ReorderPreview>{({ items }) => items.join(',')}</Listbox.ReorderPreview>}
      />,
    );
    setItemRects();
    // `a` is selected, so the drag carries the selection.
    await lift(screen.getByRole('option', { name: 'a' }), { clientY: 25 });
    drop(screen.getByRole('option', { name: 'c' }), { clientY: 290 });
    expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-settling');

    // Pick up `c` within the same frame, before the `a` preview settles.
    const c = screen.getByRole('option', { name: 'c' });
    act(() => {
      for (const [type, clientX, buttons] of [
        ['pointerdown', 0, 1],
        ['pointermove', 6, 1],
      ] as const) {
        c.dispatchEvent(
          new PointerEvent(type, {
            pointerType: 'mouse',
            pointerId: 1,
            clientX,
            clientY: 25,
            button: type === 'pointerdown' ? 0 : -1,
            buttons,
            bubbles: true,
            cancelable: true,
          }),
        );
      }
    });

    expect(c).toHaveAttribute('data-dragging');
    expect(screen.getByRole('option', { name: 'a' })).toHaveAttribute('data-settling');
    const previews = Array.from(document.querySelectorAll('[data-drag-preview]'));
    expect(previews.map((preview) => preview.textContent).sort()).toEqual(['a,b', 'c']);
    cancel();
    await flushRaf();
  });
});
