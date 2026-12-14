'use client';
import * as React from 'react';
import { Draggable } from '@base-ui/react/draggable';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';
import styles from './index.module.css';

interface Song {
  title: string;
}

const songs: Song[] = [
  { title: 'Bohemian Rhapsody' },
  { title: 'Billie Jean' },
  { title: 'Hotel California' },
  { title: 'Superstition' },
  { title: 'Dancing Queen' },
];

const librarySongKind = Draggable.createKind<Song>('demo/library-song');
const queueKind = Draggable.createKind<Listbox.ReorderProvider.DragPayload>('demo/queue-song');

export default function ExampleListboxExternalDnd() {
  const [queue, setQueue] = React.useState(songs.slice(0, 2));
  const [archived, setArchived] = React.useState<Song[]>([]);
  const library = songs.filter((song) => !queue.includes(song) && !archived.includes(song));

  function addSong(song: Song, index: number) {
    setQueue((current) =>
      current.includes(song)
        ? current
        : [...current.slice(0, index), song, ...current.slice(index)],
    );
  }

  return (
    <Draggable.Provider>
      <div className={styles.Layout}>
        <div className={styles.Panel}>
          <div className={styles.Header}>
            <span className={styles.Label}>Library</span>
          </div>
          {library.map((song) => (
            <Draggable.Root key={song.title} kind={librarySongKind} payload={song}>
              <Draggable.Trigger aria-label={song.title} className={styles.Source}>
                {song.title}
              </Draggable.Trigger>
              <Draggable.Portal>
                <Draggable.Positioner offset="pointer">
                  <Draggable.Preview className={styles.Preview}>{song.title}</Draggable.Preview>
                </Draggable.Positioner>
              </Draggable.Portal>
            </Draggable.Root>
          ))}
        </div>
        <Listbox.ReorderProvider kind={queueKind} onItemsReorder={setQueue}>
          <Listbox.Root multiple>
            <div className={styles.Panel}>
              <div className={styles.Header}>
                <Listbox.Label className={styles.Label}>Queue</Listbox.Label>
              </div>
              <Listbox.List
                className={styles.List}
                render={
                  <Draggable.Target
                    accept={librarySongKind}
                    // The items handle drops on themselves. The list only accepts drops when it's empty.
                    canDrop={() => queue.length === 0}
                    onDraggableDrop={(eventDetails) => addSong(eventDetails.source.payload, 0)}
                  />
                }
              >
                {queue.map((song) => (
                  <Listbox.ItemExternalDropTarget
                    key={song.title}
                    value={song}
                    accept={librarySongKind}
                    onDraggableDrop={(eventDetails) =>
                      addSong(eventDetails.source.payload, eventDetails.destination.index)
                    }
                    className={styles.Item}
                  >
                    <Listbox.ItemIndicator className={styles.ItemIndicator}>
                      <CheckIcon />
                    </Listbox.ItemIndicator>
                    <span className={styles.ItemText}>{song.title}</span>
                    <Listbox.ReorderPreview offset="pointer" className={styles.Preview}>
                      {({ items }) => items.map((item: Song) => item.title).join(', ')}
                    </Listbox.ReorderPreview>
                  </Listbox.ItemExternalDropTarget>
                ))}
              </Listbox.List>
            </div>
          </Listbox.Root>
        </Listbox.ReorderProvider>
        <div className={styles.Panel}>
          <div className={styles.Header}>
            <span className={styles.Label}>Archive</span>
          </div>
          <Draggable.Target
            accept={queueKind}
            aria-label="Archive songs"
            className={styles.Archive}
            onDraggableDrop={(eventDetails) => {
              const { items } = Listbox.getDraggedItems<Song>(eventDetails.source);
              setArchived((current) => [...current, ...items]);
              setQueue((current) => current.filter((song) => !items.includes(song)));
            }}
          >
            {archived.length > 0
              ? archived.map((song) => song.title).join(', ')
              : 'Drop songs here'}
          </Draggable.Target>
        </div>
      </div>
    </Draggable.Provider>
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
