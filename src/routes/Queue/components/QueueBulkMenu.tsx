import * as React from 'react';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import { ActionMenu } from '@/components/action-menu';
import Button from '@/components/semantic/Button';
import IconConstants from '@/constants/IconConstants';
import { useTableSelection } from '@/components/table/TableSelection';
import { QueueBulkActionMenu } from '@/actions/ui/queue';

interface QueueBulkMenuProps {
  queueT: UI.ModuleTranslator;
}

// Actions for the selected bundles
const QueueBulkMenu: React.FC<QueueBulkMenuProps> = ({ queueT }) => {
  const { items, clear } = useTableSelection<API.QueueBundle>();
  if (!items.length) {
    return null;
  }

  return (
    <>
      <ActionMenu
        className="top left pointing"
        caption={queueT.t('selectedBundles', {
          defaultValue: 'Selected ({{total}})...',
          replace: { total: items.length },
        })}
        actions={QueueBulkActionMenu}
        itemData={{ id: 'selected', bundles: items, onRemoved: clear }}
        triggerIcon="chevron up"
        button={true}
      />
      <Button
        icon={IconConstants.CANCEL}
        caption=""
        aria-label={queueT.translate('Clear selection')}
        onClick={clear}
      />
    </>
  );
};

export default QueueBulkMenu;
