'use client';
import * as React from 'react';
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

export default function ExampleListboxReorderHandle() {
  const [songs, setSongs] = React.useState(initialSongs);

  return (
    <Listbox.ReorderProvider onItemsReorder={setSongs}>
      <Listbox.Root multiple defaultValue={[initialSongs[0]]}>
        <div className={styles.Panel}>
          <div className={styles.Header}>
            <Listbox.Label className={styles.Label}>Queue</Listbox.Label>
          </div>
          <Listbox.List className={styles.List}>
            {songs.map((song) => (
              <Listbox.Item
                key={song.title}
                value={song}
                className={`${styles.Item} ${styles.ItemWithHandle}`}
              >
                <Listbox.ReorderHandle className={styles.DragHandle}>
                  <GripIcon />
                </Listbox.ReorderHandle>
                <Listbox.ItemIndicator className={styles.ItemIndicator}>
                  <CheckIcon />
                </Listbox.ItemIndicator>
                <span className={styles.ItemText}>{song.title}</span>
                <Listbox.ReorderPreview className={styles.Preview}>
                  {({ items }) => items.map((item: Song) => item.title).join(', ')}
                </Listbox.ReorderPreview>
              </Listbox.Item>
            ))}
          </Listbox.List>
        </div>
      </Listbox.Root>
    </Listbox.ReorderProvider>
  );
}

function GripIcon(props: React.ComponentProps<'svg'>) {
  return (
    <svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor" aria-hidden {...props}>
      <circle cx="2" cy="2" r="1.25" />
      <circle cx="6" cy="2" r="1.25" />
      <circle cx="2" cy="7" r="1.25" />
      <circle cx="6" cy="7" r="1.25" />
      <circle cx="2" cy="12" r="1.25" />
      <circle cx="6" cy="12" r="1.25" />
    </svg>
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
