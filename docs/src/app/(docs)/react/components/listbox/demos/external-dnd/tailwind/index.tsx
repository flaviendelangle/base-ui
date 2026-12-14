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
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-52 border border-neutral-950 bg-white text-neutral-950 dark:border-white dark:bg-neutral-950 dark:text-white has-[[role=listbox]:focus-visible]:outline-2 has-[[role=listbox]:focus-visible]:-outline-offset-1 has-[[role=listbox]:focus-visible]:outline-neutral-950 dark:has-[[role=listbox]:focus-visible]:outline-white">
          <div className="border-b border-neutral-200 px-3.5 py-3 dark:border-neutral-800">
            <span className="cursor-default text-sm font-bold">Library</span>
          </div>
          {library.map((song) => (
            <Draggable.Root key={song.title} kind={librarySongKind} payload={song}>
              <Draggable.Trigger
                aria-label={song.title}
                className="block w-full cursor-grab px-3.5 py-1.5 text-left text-sm select-none outline-0 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-950 dark:hover:bg-neutral-800 dark:focus-visible:outline-white"
              >
                {song.title}
              </Draggable.Trigger>
              <Draggable.Portal>
                <Draggable.Positioner offset="pointer">
                  <Draggable.Preview className="border border-neutral-950 bg-white px-3 py-1.5 font-sans text-sm whitespace-nowrap text-neutral-950 shadow-[0.25rem_0.25rem_0_rgb(0_0_0/12%)] dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none">
                    {song.title}
                  </Draggable.Preview>
                </Draggable.Positioner>
              </Draggable.Portal>
            </Draggable.Root>
          ))}
        </div>
        <Listbox.ReorderProvider kind={queueKind} onItemsReorder={setQueue}>
          <Listbox.Root multiple>
            <div className="w-52 border border-neutral-950 bg-white text-neutral-950 dark:border-white dark:bg-neutral-950 dark:text-white has-[[role=listbox]:focus-visible]:outline-2 has-[[role=listbox]:focus-visible]:-outline-offset-1 has-[[role=listbox]:focus-visible]:outline-neutral-950 dark:has-[[role=listbox]:focus-visible]:outline-white">
              <div className="border-b border-neutral-200 px-3.5 py-3 dark:border-neutral-800">
                <Listbox.Label className="cursor-default text-sm font-bold">Queue</Listbox.Label>
              </div>
              <Listbox.List
                className="min-h-9 max-h-72 overflow-y-auto outline-hidden"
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
        <div className="w-52 border border-neutral-950 bg-white text-neutral-950 dark:border-white dark:bg-neutral-950 dark:text-white has-[[role=listbox]:focus-visible]:outline-2 has-[[role=listbox]:focus-visible]:-outline-offset-1 has-[[role=listbox]:focus-visible]:outline-neutral-950 dark:has-[[role=listbox]:focus-visible]:outline-white">
          <div className="border-b border-neutral-200 px-3.5 py-3 dark:border-neutral-800">
            <span className="cursor-default text-sm font-bold">Archive</span>
          </div>
          <Draggable.Target
            accept={queueKind}
            aria-label="Archive songs"
            className="box-border min-h-16 px-3.5 py-3 text-sm text-neutral-500 data-drag-over:bg-neutral-100 dark:text-neutral-400 dark:data-drag-over:bg-neutral-800"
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
