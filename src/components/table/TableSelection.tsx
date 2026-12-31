import * as React from 'react';

import * as API from '@/types/api';

import { RowWrapperCellChildProps } from './RowWrapperCell';

export interface SelectableItem {
  id: API.IdType;
}

interface TableSelectionContextType<ItemT extends SelectableItem = any> {
  // Item data is from the time when the item was selected
  items: ItemT[];
  isSelected: (id: API.IdType) => boolean;
  setSelected: (item: ItemT, selected: boolean) => void;
  clear: () => void;
}

const TableSelectionContext = React.createContext<TableSelectionContextType | null>(null);

export const useTableSelection = <ItemT extends SelectableItem>() => {
  const context = React.useContext(TableSelectionContext);
  if (!context) {
    throw new Error('Missing TableSelectionProvider');
  }

  return context as TableSelectionContextType<ItemT>;
};

export const TableSelectionProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const [selected, setSelected] = React.useState<Map<API.IdType, SelectableItem>>(
    () => new Map(),
  );

  const value = React.useMemo<TableSelectionContextType>(
    () => ({
      items: Array.from(selected.values()),
      isSelected: (id) => selected.has(id),
      setSelected: (item, isSelected) => {
        setSelected((prev) => {
          const next = new Map(prev);
          if (isSelected) {
            next.set(item.id, item);
          } else {
            next.delete(item.id);
          }

          return next;
        });
      },
      clear: () => setSelected(new Map()),
    }),
    [selected],
  );

  return (
    <TableSelectionContext.Provider value={value}>
      {children}
    </TableSelectionContext.Provider>
  );
};

interface SelectionCellProps extends RowWrapperCellChildProps<undefined, any> {
  labelGetter: (item: any) => string;
}

// The selection must be read from the context as table cells won't be
// updated until the row data changes
export const SelectionCell: React.FC<SelectionCellProps> = ({
  rowDataGetter,
  labelGetter,
}) => {
  const { isSelected, setSelected } = useTableSelection();
  const item = rowDataGetter!();
  return (
    <input
      type="checkbox"
      aria-label={labelGetter(item)}
      checked={isSelected(item.id)}
      onChange={(evt) => setSelected(item, evt.target.checked)}
    />
  );
};
