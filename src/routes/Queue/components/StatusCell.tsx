import * as React from 'react';
import classNames from 'classnames';

import Progress from '@/components/semantic/Progress';
import { RowWrapperCellChildProps } from '@/components/table/RowWrapperCell';

import * as API from '@/types/api';
import * as UI from '@/types/ui';
import { useFormatter } from '@/context/FormatterContext';
import { getModuleT } from '@/utils/TranslationUtils';

const getProgressStatusClass = (
  cellData: API.QueueBundleStatus,
  rowData: API.QueueBundle,
) => {
  if (cellData.completed) {
    return 'success';
  }

  const statusId = cellData.id;
  return classNames(
    {
      grey:
        (!statusId || statusId === API.QueueBundleStatusEnum.QUEUED) &&
        rowData.speed === 0,
    },
    {
      blue:
        (!statusId || statusId === API.QueueBundleStatusEnum.QUEUED) && rowData.speed > 0,
    },
    {
      red: cellData.failed,
    },
  );
};

const StatusCell: React.FC<
  RowWrapperCellChildProps<API.QueueBundleStatus, API.QueueBundle>
> = ({ cellData, rowDataGetter, t }) => {
  const { formatShortDateTime } = useFormatter();
  if (cellData!.failed && cellData?.id !== API.QueueBundleStatusEnum.DOWNLOAD_ERROR) {
    // There isn't much space for other information
    return <span className="error">{cellData!.str}</span>;
  }

  const rowData = rowDataGetter!();

  let caption = cellData!.str;
  if (
    rowData.resume_time > 0 &&
    rowData.priority.id === API.QueuePriorityEnum.PAUSED_FORCED &&
    cellData!.id === API.QueueBundleStatusEnum.QUEUED
  ) {
    caption = getModuleT(t!, UI.Modules.QUEUE).t('pausedUntil', {
      defaultValue: 'Paused until {{time}}',
      replace: { time: formatShortDateTime(rowData.resume_time) },
    });
  }

  return (
    <Progress
      className={getProgressStatusClass(cellData!, rowData)}
      caption={caption}
      percent={(rowData.downloaded_bytes * 100) / rowData.size}
    />
  );
};

export default StatusCell;
