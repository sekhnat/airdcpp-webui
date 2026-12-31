import * as React from 'react';
import { Column } from 'fixed-data-table-2';

import VirtualTable from '@/components/table/VirtualTable';

import PriorityMenu from '@/routes/Queue/components/PriorityMenu';
import StatusCell from '@/routes/Queue/components/StatusCell';
import QueueBundleViewStore from '@/stores/views/QueueBundleViewStore';

import BundleFileDialog from '@/routes/Queue/components/file-dialog/BundleFileDialog';
import SourceDialog from '@/routes/Queue/components/source-dialog/BundleSourceDialog';

import { ActionMenu } from '@/components/action-menu';
import Message from '@/components/semantic/Message';

import {
  ActionLinkCell,
  FileActionCell,
  SizeCell,
  SpeedCell,
  AbbreviatedDurationCell,
  DurationCell,
} from '@/components/table/Cell';

import '../style.css';
import { RowWrapperCellChildProps } from '@/components/table/RowWrapperCell';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import { useTranslation } from 'react-i18next';
import { useSession } from '@/context/AppStoreContext';
import { hasAccess } from '@/utils/AuthUtils';
import { SelectionCell, TableSelectionProvider } from '@/components/table/TableSelection';
import QueueBulkMenu from './QueueBulkMenu';
import { getModuleT } from '@/utils/TranslationUtils';
import { setBundlePriority } from '@/services/api/QueueApi';
import IconConstants from '@/constants/IconConstants';
import MenuConstants from '@/constants/MenuConstants';
import {
  QueueActionMenu,
  QueueBundleActionMenu,
  QueueBundleActionModule,
  QueueBundleViewContentAction,
  QueueBundleViewSourcesAction,
} from '@/actions/ui/queue';

const PriorityCell: React.FC<
  RowWrapperCellChildProps<API.QueuePriority, API.QueueBundle>
> = ({ rowDataGetter, t }) => (
  <PriorityMenu item={rowDataGetter!()} prioAction={setBundlePriority} t={t!} />
);

const rowClassNameGetter = (rowData: API.QueueBundle) => {
  const isPaused =
    rowData.priority.id === API.QueuePriorityEnum.PAUSED ||
    rowData.priority.id === API.QueuePriorityEnum.PAUSED_FORCED;

  if (rowData.status.failed) {
    return 'failed';
  }

  if (isPaused) {
    return 'paused';
  }

  if (rowData.status.downloaded) {
    return 'downloaded';
  }

  return 'pending';
};

const isActive = (cellData: any, rowData: API.QueueBundle) => {
  return !rowData.status.downloaded;
};

const isDownloaded = (cellData: any, rowData: API.QueueBundle) => {
  return rowData.status.downloaded;
};

const isRunning = (cellData: any, rowData: API.QueueBundle) => {
  return rowData.speed > 0;
};

const Queue: React.FC = () => {
  const { t: plainT } = useTranslation();
  const queueT = getModuleT(plainT, UI.Modules.QUEUE);
  const { t, translate } = queueT;

  const session = useSession();
  const editAccess = hasAccess(session, API.AccessEnum.QUEUE_EDIT);

  const emptyRowsNodeGetter = () => (
    <Message
      title={t('queueEmpty', 'The queue is empty')}
      icon={IconConstants.FILE}
      description={t(
        'queueEmptyDesc',
        'New items can be queued from search or filelists',
      )}
    />
  );

  return (
    <TableSelectionProvider>
      <VirtualTable
        emptyRowsNodeGetter={emptyRowsNodeGetter}
        store={QueueBundleViewStore}
        footerData={
          <>
            <ActionMenu
              className="top left pointing"
              caption={translate('Actions...')}
              actions={QueueActionMenu}
              header={translate('Queue actions')}
              triggerIcon="chevron up"
              button={true}
              remoteMenuId={MenuConstants.QUEUE}
            />
            <QueueBulkMenu queueT={queueT} />
          </>
        }
        rowClassNameGetter={rowClassNameGetter}
        moduleId={UI.Modules.QUEUE}
      >
        {editAccess ? (
          <Column
            name="Selection"
            width={35}
            columnKey="selection"
            sortable={false}
            cell={
              <SelectionCell
                labelGetter={(bundle: API.QueueBundle) =>
                  t('selectItem', {
                    defaultValue: 'Select {{name}}',
                    replace: { name: bundle.name },
                  })
                }
              />
            }
          />
        ) : null}
        <Column
          name="Name"
          width={200}
          flexGrow={4}
          columnKey="name"
          cell={
            <FileActionCell
              actions={QueueBundleActionMenu}
              remoteMenuId={MenuConstants.QUEUE_BUNDLE}
              ids={[
                'content',
                'sources',
                'divider',
                'search',
                'searchAlternates',
                'divider2',
                'pauseFor',
                'sequential',
                'slowDisconnect',
                'removeOfflineSources',
                'recheck',
                'divider4',
                'remove',
                'divider',
                'rescan',
                'forceShare',
              ]}
            />
          }
        />
        <Column
          name="Size"
          width={60}
          columnKey="size"
          cell={<SizeCell />}
          flexGrow={1}
        />
        <Column
          name="Type/content"
          width={150}
          columnKey="type"
          hideWidth={1000}
          cell={
            <ActionLinkCell
              action={QueueBundleViewContentAction}
              moduleData={QueueBundleActionModule}
            />
          }
        />
        <Column
          name="Status"
          width={120}
          flexGrow={3}
          columnKey="status"
          cell={<StatusCell />}
        />
        <Column
          name="Sources"
          width={60}
          columnKey="sources"
          renderCondition={isActive}
          flexGrow={1}
          cell={
            <ActionLinkCell
              action={QueueBundleViewSourcesAction}
              moduleData={QueueBundleActionModule}
            />
          }
        />
        <Column
          name="Time left"
          width={50}
          columnKey="seconds_left"
          renderCondition={isRunning}
          cell={<AbbreviatedDurationCell />}
        />
        <Column
          name="Speed"
          width={50}
          columnKey="speed"
          cell={<SpeedCell />}
          renderCondition={isRunning}
          flexGrow={1}
        />
        <Column
          name="Priority"
          width={80}
          columnKey="priority"
          renderCondition={isActive}
          cell={<PriorityCell />}
          flexGrow={1}
        />
        <Column
          name="Added"
          width={100}
          columnKey="time_added"
          cell={<DurationCell />}
          hideWidth={1400}
        />
        <Column
          name="Finished"
          width={100}
          columnKey="time_finished"
          cell={<DurationCell />}
          renderCondition={isDownloaded}
          hideWidth={1200}
        />
      </VirtualTable>
      <SourceDialog queueT={queueT} />
      <BundleFileDialog />
    </TableSelectionProvider>
  );
};

export default Queue;
