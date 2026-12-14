'use client';
import * as React from 'react';
import { ListboxPreview as Listbox } from '@base-ui/react/listbox';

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
        <div className="w-64 border border-neutral-950 bg-white text-neutral-950 dark:border-white dark:bg-neutral-950 dark:text-white has-[[role=listbox]:focus-visible]:outline-2 has-[[role=listbox]:focus-visible]:-outline-offset-1 has-[[role=listbox]:focus-visible]:outline-neutral-950 dark:has-[[role=listbox]:focus-visible]:outline-white">
          <div className="border-b border-neutral-200 px-3.5 py-3 dark:border-neutral-800">
            <Listbox.Label className="cursor-default text-sm font-bold">Queue</Listbox.Label>
          </div>
          <Listbox.List className="max-h-72 overflow-y-auto outline-hidden">
            {songs.map((song) => (
              <Listbox.Item
                key={song.title}
                value={song}
                className="relative grid cursor-default grid-cols-[0.75rem_1rem_1fr] items-center gap-3 px-3.5 py-1.5 text-sm outline-0 select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white not-data-moving:data-highlighted:bg-neutral-100 dark:not-data-moving:data-highlighted:bg-neutral-800 data-moving:opacity-35 data-[drop-position=before]:before:pointer-events-none data-[drop-position=before]:before:absolute data-[drop-position=before]:before:inset-x-0 data-[drop-position=before]:before:-top-px data-[drop-position=before]:before:h-0.5 data-[drop-position=before]:before:bg-neutral-950 data-[drop-position=before]:before:content-[''] dark:data-[drop-position=before]:before:bg-white data-[drop-position=after]:after:pointer-events-none data-[drop-position=after]:after:absolute data-[drop-position=after]:after:inset-x-0 data-[drop-position=after]:after:-bottom-px data-[drop-position=after]:after:h-0.5 data-[drop-position=after]:after:bg-neutral-950 data-[drop-position=after]:after:content-[''] dark:data-[drop-position=after]:after:bg-white"
              >
                <Listbox.ReorderHandle className="flex cursor-grab items-center justify-center text-neutral-500 active:cursor-grabbing dark:text-neutral-400">
                  <GripIcon />
                </Listbox.ReorderHandle>
                <Listbox.ItemIndicator className="col-start-2">
                  <CheckIcon />
                </Listbox.ItemIndicator>
                <span className="col-start-3">{song.title}</span>
                <Listbox.ReorderPreview className="border border-neutral-950 bg-white px-3 py-1.5 font-sans text-sm whitespace-nowrap text-neutral-950 shadow-[0.25rem_0.25rem_0_rgb(0_0_0/12%)] dark:border-white dark:bg-neutral-950 dark:text-white dark:shadow-none">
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
