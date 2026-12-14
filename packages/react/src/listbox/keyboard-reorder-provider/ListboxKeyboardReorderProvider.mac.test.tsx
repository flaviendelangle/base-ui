import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@mui/internal-test-utils';
import { createRenderer } from '#test-utils';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';

vi.mock('@base-ui/utils/platform', async () => {
  const actual =
    await vi.importActual<typeof import('@base-ui/utils/platform')>('@base-ui/utils/platform');
  return { platform: { ...actual.platform, os: { ...actual.platform.os, mac: true } } };
});

describe('<Listbox.KeyboardReorderProvider /> on macOS', () => {
  const { render } = createRenderer();

  // With `multiple="opt-in"`, Option+Arrow also moves focus without the selection on macOS.
  it('moves the item on Option+Arrow with opt-in multiple selection, and keeps focus on it', async () => {
    const onFocusB = vi.fn();
    function Example() {
      const [items, setItems] = React.useState(['a', 'b', 'c', 'd']);
      return (
        <Listbox.KeyboardReorderProvider onItemsReorder={setItems}>
          <Listbox.Root multiple="opt-in">
            <Listbox.List>
              {items.map((value) => (
                <Listbox.Item
                  key={value}
                  value={value}
                  onFocus={value === 'b' ? onFocusB : undefined}
                >
                  {value}
                </Listbox.Item>
              ))}
            </Listbox.List>
          </Listbox.Root>
        </Listbox.KeyboardReorderProvider>
      );
    }
    await render(<Example />);
    await act(async () => screen.getByRole('option', { name: 'c' }).focus());

    // Await CompositeList's MutationObserver after the synchronous DOM reorder.
    // eslint-disable-next-line testing-library/no-unnecessary-act
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('option', { name: 'c' }), {
        key: 'ArrowUp',
        altKey: true,
      });
    });

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'a',
      'c',
      'b',
      'd',
    ]);
    expect(screen.getByRole('option', { name: 'c' })).toHaveFocus();
    // The list doesn't also move focus to the previous item.
    expect(onFocusB).not.toHaveBeenCalled();
  });
});
