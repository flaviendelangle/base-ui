'use client';
import * as React from 'react';
import { Draggable } from '@base-ui/react/draggable';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';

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
      <div className="flex flex-wrap items-start gap-4">
        {queues.map((queue, queueIndex) => (
          <Listbox.ReorderProvider
            key={queueIndex}
            kind={queueKind}
            onItemsReorder={(order: Song[]) => setQueue(queueIndex, order)}
          >
            <Listbox.Root multiple>
              <div className="w-52 border border-neutral-950 bg-white text-neutral-950 dark:border-white dark:bg-neutral-950 dark:text-white has-[[role=listbox]:focus-visible]:outline-2 has-[[role=listbox]:focus-visible]:-outline-offset-1 has-[[role=listbox]:focus-visible]:outline-neutral-950 dark:has-[[role=listbox]:focus-visible]:outline-white">
                <div className="border-b border-neutral-200 px-3.5 py-3 dark:border-neutral-800">
                  <Listbox.Label className="cursor-default text-sm font-bold">
                    {queueIndex === 0 ? 'Queue' : 'Up next'}
                  </Listbox.Label>
                </div>
                <Listbox.List
                  className="min-h-9 max-h-72 overflow-y-auto outline-hidden"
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
                      className="relative grid cursor-grab grid-cols-[1rem_1fr] items-center gap-3 px-3.5 py-1.5 text-sm outline-0 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white not-data-moving:data-highlighted:bg-neutral-100 dark:not-data-moving:data-highlighted:bg-neutral-800 data-moving:opacity-35 data-[drop-position=before]:before:pointer-events-none data-[drop-position=before]:before:absolute data-[drop-position=before]:before:inset-x-0 data-[drop-position=before]:before:-top-px data-[drop-position=before]:before:h-0.5 data-[drop-position=before]:before:bg-neutral-950 data-[drop-position=before]:before:content-[''] dark:data-[drop-position=before]:before:bg-white data-[drop-position=after]:after:pointer-events-none data-[drop-position=after]:after:absolute data-[drop-position=after]:after:inset-x-0 data-[drop-position=after]:after:-bottom-px data-[drop-position=after]:after:h-0.5 data-[drop-position=after]:after:bg-neutral-950 data-[drop-position=after]:after:content-[''] dark:data-[drop-position=after]:after:bg-white"
                    >
                      <Listbox.ItemIndicator className="col-start-1">
                        <CheckIcon />
                      </Listbox.ItemIndicator>
                      <span className="col-start-2">{song.title}</span>
                      <Listbox.ReorderPreview
                        offset="pointer"
                        className="border border-neutral-950 bg-white px-3 py-1.5 font-sans text-sm whitespace-nowrap text-neutral-950 shadow-[0.25rem_0.25rem_0_rgb(0_0_0/12%)] dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none"
                      >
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
