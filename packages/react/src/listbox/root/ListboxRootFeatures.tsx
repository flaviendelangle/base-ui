'use client';
import * as React from 'react';
import { EMPTY_ARRAY } from '@base-ui/utils/empty';
import { warn } from '@base-ui/utils/warn';
import { ListboxRootContext } from './ListboxRootContext';

/**
 * What a provider wrapping `Listbox.Root` adds to the listbox, such as reordering.
 * Only the provider imports the feature's implementation, so listboxes that don't
 * render the provider don't bundle it.
 */
export interface ListboxRootFeature {
  /** The provider's part name, such as `ReorderProvider`, for warnings. */
  name: string;
  /**
   * Wraps the root's children with the feature's React logic, which reads the store
   * with `useListboxRootContext()`.
   */
  render: (children: React.ReactNode) => React.ReactNode;
}

/**
 * The features of the providers wrapping a `Listbox.Root`. Each root resets it, so
 * a listbox nested in another listbox's items doesn't inherit them.
 */
export const ListboxRootFeaturesContext =
  React.createContext<readonly ListboxRootFeature[]>(EMPTY_ARRAY);

function warnMisplacedProvider(name: string) {
  warn(
    `<Listbox.${name}> has no effect inside <Listbox.Root>.`,
    'Providers configure the listbox they wrap.',
    `Render <Listbox.${name}> around <Listbox.Root> instead.`,
  );
}

/**
 * Adds a feature to the `Listbox.Root` it wraps, after the features of the
 * providers around it.
 */
export function ListboxRootFeatureProvider(props: ListboxRootFeatureProvider.Props) {
  const { feature, children } = props;
  const parentFeatures = React.useContext(ListboxRootFeaturesContext);
  const features = React.useMemo(() => [...parentFeatures, feature], [parentFeatures, feature]);

  // A provider without children can't wrap a root, so inside a root it's misplaced.
  const insideRoot = React.useContext(ListboxRootContext) !== undefined;
  const childlessInsideRoot = insideRoot && children == null;
  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && childlessInsideRoot) {
      warnMisplacedProvider(feature.name);
    }
  }, [childlessInsideRoot, feature.name]);

  return (
    <ListboxRootFeaturesContext.Provider value={features}>
      {children}
    </ListboxRootFeaturesContext.Provider>
  );
}

export namespace ListboxRootFeatureProvider {
  export interface Props {
    feature: ListboxRootFeature;
    children?: React.ReactNode;
  }
}

/**
 * Warns about the providers between a root and its list. The root resets the
 * features it applies, so any feature a list still sees comes from a provider
 * rendered inside the root, where it configures nothing.
 */
export function useWarnMisplacedListboxRootFeatures() {
  const features = React.useContext(ListboxRootFeaturesContext);
  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      for (const feature of features) {
        warnMisplacedProvider(feature.name);
      }
    }
  }, [features]);
}
