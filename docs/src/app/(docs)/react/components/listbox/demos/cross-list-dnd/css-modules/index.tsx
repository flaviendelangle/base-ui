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

const queueKind = Draggable.createKind<Listbox.ReorderProvider.DragPayload>('demo/queue-song');

export default function ExampleListboxCrossListDnd() {
  const [queues, setQueues] = React.useState([songs.slice(0, 3), songs.slice(3)]);

  function setQueue(queueIndex: number, queue: Song[]) {
    setQueues((current) => current.map((entry, index) => (index === queueIndex ? queue : entry)));
  }

  function transfer(moved: Song[], queueIndex: number, index: number) {
    setQueues((current) => {
      const next = current.map((queue) => queue.filter((song) => !moved.includes(song)));
      next[queueIndex].splice(index, 0, ...moved);
      return next;
    });
  }

  return (
    <Draggable.Provider>
      <div className={styles.Layout}>
        {queues.map((queue, queueIndex) => (
          <Listbox.ReorderProvider
            key={queueIndex}
            kind={queueKind}
            onItemsReorder={(order: Song[]) => setQueue(queueIndex, order)}
          >
            <Listbox.Root multiple>
              <div className={styles.Panel}>
                <div className={styles.Header}>
                  <Listbox.Label className={styles.Label}>
                    {queueIndex === 0 ? 'Queue' : 'Up next'}
                  </Listbox.Label>
                </div>
                <Listbox.List
                  className={styles.List}
                  render={
                    <Draggable.Target
                      accept={queueKind}
                      // The items handle drops on themselves. The list only accepts drops when it's empty.
                      canDrop={() => queue.length === 0}
                      onDraggableDrop={(eventDetails) =>
                        transfer(Listbox.getDraggedItems(eventDetails.source).items, queueIndex, 0)
                      }
                    />
                  }
                >
                  {queue.map((song) => (
                    <Listbox.ItemExternalDropTarget
                      key={song.title}
                      value={song}
                      accept={queueKind}
                      onDraggableDrop={(eventDetails) =>
                        transfer(
                          Listbox.getDraggedItems(eventDetails.source).items,
                          queueIndex,
                          eventDetails.destination.index,
                        )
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
        ))}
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
