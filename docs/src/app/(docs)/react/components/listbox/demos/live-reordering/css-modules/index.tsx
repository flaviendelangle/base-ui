'use client';
import * as React from 'react';
import { Draggable } from '@base-ui/react/draggable';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import styles from '../../reordering/css-modules/index.module.css';

interface Song {
  title: string;
}

const initialSongs: Song[] = [
  { title: 'Billie Jean' },
  { title: 'Dancing Queen' },
  { title: 'Hotel California' },
  { title: 'Heroes' },
  { title: 'Superstition' },
  { title: 'Respect' },
];

export default function ExampleListboxLiveReordering() {
  const listRef = React.useRef<HTMLDivElement>(null);
  const [songs, setSongs] = React.useState(initialSongs);

  return (
    <Listbox.ReorderProvider reorderOn="move" onItemsReorder={setSongs}>
      <Listbox.Root defaultValue={initialSongs[0]}>
        <div className={styles.Panel}>
          <div className={styles.Header}>
            <Listbox.Label className={styles.Label}>Queue</Listbox.Label>
          </div>
          <Listbox.List ref={listRef} className={styles.List}>
            {songs.map((song) => (
              <Listbox.Item key={song.title} value={song} className={styles.Item}>
                <Listbox.ItemIndicator className={styles.ItemIndicator}>
                  <CheckIcon />
                </Listbox.ItemIndicator>
                <span className={styles.ItemText}>{song.title}</span>
                <Listbox.ReorderPreview
                  offset="source"
                  modifiers={[
                    Draggable.restrictToVerticalAxis,
                    Draggable.restrictToElement(listRef),
                  ]}
                />
              </Listbox.Item>
            ))}
          </Listbox.List>
        </div>
      </Listbox.Root>
    </Listbox.ReorderProvider>
  );
}

function CheckIcon(props: React.ComponentProps<'svg'>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      {...props}
      style={{ display: 'block', ...props.style }}
    >
      <path d="m2.5 8.5 4 4 7-9" />
    </svg>
  );
}
