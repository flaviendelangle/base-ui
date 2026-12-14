'use client';
import * as React from 'react';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import styles from '../../hero/css-modules/index.module.css';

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

export default function ExampleListboxKeyboardReordering() {
  const [songs, setSongs] = React.useState(initialSongs);

  return (
    <Listbox.KeyboardReorderProvider onItemsReorder={setSongs}>
      <Listbox.Root defaultValue={initialSongs[0]}>
        <div className={styles.Panel}>
          <div className={styles.Header}>
            <Listbox.Label className={styles.Label}>Queue</Listbox.Label>
          </div>
          <Listbox.List className={styles.List}>
            {songs.map((song) => (
              <Listbox.Item key={song.title} value={song} className={styles.Item}>
                <Listbox.ItemIndicator className={styles.ItemIndicator}>
                  <CheckIcon />
                </Listbox.ItemIndicator>
                <span className={styles.ItemText}>{song.title}</span>
              </Listbox.Item>
            ))}
          </Listbox.List>
        </div>
      </Listbox.Root>
    </Listbox.KeyboardReorderProvider>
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
