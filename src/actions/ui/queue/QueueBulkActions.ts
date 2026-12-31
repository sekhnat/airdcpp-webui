import IconConstants from '@/constants/IconConstants';
import QueueConstants from '@/constants/QueueConstants';
import { PriorityEnum } from '@/constants/PriorityConstants';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import {
  pauseBundle,
  recheckBundle,
  removeBundle,
  setBundlePriority,
} from '@/services/api/QueueApi';
import { APISocket } from '@/services/SocketService';
import { PausePresets } from './QueueBundleActions';

export interface QueueBulkData {
  id: string;
  bundles: API.QueueBundle[];
  onRemoved: () => void;
}

type Handler = UI.ActionHandler<QueueBulkData>;
type BundleHandler = (bundle: API.QueueBundle, socket: APISocket) => Promise<any>;

const isUnfinished = (bundle: API.QueueBundle) => bundle.time_finished === 0;
const hasUnfinished: UI.ActionFilter<QueueBulkData> = ({ itemData }) =>
  itemData.bundles.some(isUnfinished);

// Run the action for each bundle and report the failed ones together
const runForBundles = async (
  bundles: API.QueueBundle[],
  handler: BundleHandler,
  socket: APISocket,
) => {
  const errors: string[] = [];
  for (const bundle of bundles) {
    try {
      await handler(bundle, socket);
    } catch (e) {
      errors.push(`${bundle.name}: ${e.message}`);
    }
  }

  if (errors.length) {
    throw new Error(`${errors.length}/${bundles.length}\n${errors.join('\n')}`);
  }

  return { count: bundles.length };
};

const createUnfinishedHandler =
  (handler: BundleHandler): Handler =>
  ({ itemData, socket }) =>
    runForBundles(itemData.bundles.filter(isUnfinished), handler, socket);

const createPriorityAction = (id: API.QueuePriorityEnum, displayName: string) => ({
  id: `priority${id}`,
  displayName,
  access: API.AccessEnum.QUEUE_EDIT,
  handler: createUnfinishedHandler((bundle, socket) =>
    setBundlePriority(bundle, id, socket),
  ),
});

const PriorityActions = Object.values(PriorityEnum).reduce(
  (reduced, { id, str }) => {
    reduced[`priority${id}`] = createPriorityAction(id, str);
    return reduced;
  },
  {} as UI.ChildActionListType<QueueBulkData, void>,
);

const PauseActions = PausePresets.reduce(
  (reduced, { id, displayName, seconds }) => {
    reduced[id] = {
      id,
      displayName,
      access: API.AccessEnum.QUEUE_EDIT,
      handler: createUnfinishedHandler((bundle, socket) =>
        pauseBundle(bundle, seconds, socket),
      ),
    };
    return reduced;
  },
  {} as UI.ChildActionListType<QueueBulkData, void>,
);

const handleRemove: Handler = async ({ itemData, socket }, removeFinished) => {
  try {
    return await runForBundles(
      itemData.bundles,
      (bundle) => removeBundle(bundle, !!removeFinished, socket),
      socket,
    );
  } finally {
    itemData.onRemoved();
  }
};

const QueueBulkActions: UI.ActionListType<QueueBulkData> = {
  priority: {
    id: 'priority',
    displayName: 'Set priority',
    icon: IconConstants.EDIT,
    children: {
      ...PriorityActions,
      auto: createPriorityAction(API.QueuePriorityEnum.DEFAULT, 'Auto'),
    },
  },
  pauseFor: {
    id: 'pauseFor',
    displayName: 'Pause for',
    icon: IconConstants.PAUSE,
    children: PauseActions,
  },
  searchAlternates: {
    id: 'searchAlternates',
    displayName: 'Search for alternates',
    access: API.AccessEnum.QUEUE_EDIT,
    icon: IconConstants.SEARCH_ALTERNATES,
    filter: hasUnfinished,
    handler: createUnfinishedHandler((bundle, socket) =>
      socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/search`),
    ),
  },
  recheck: {
    id: 'recheck',
    displayName: 'Recheck integrity',
    access: API.AccessEnum.QUEUE_EDIT,
    icon: IconConstants.REFRESH_COLORED,
    handler: ({ itemData, socket }) =>
      runForBundles(itemData.bundles, recheckBundle, socket),
  },
  divider: null,
  remove: {
    id: 'remove',
    displayName: 'Remove',
    access: API.AccessEnum.QUEUE_EDIT,
    icon: IconConstants.REMOVE,
    confirmation: {
      content: 'Are you sure that you want to remove {{item.bundles.length}} bundles?',
      approveCaption: 'Remove bundles',
      rejectCaption: `Don't remove`,
      checkboxCaption: 'Remove finished files',
    },
    handler: handleRemove,
  },
};

export const QueueBulkActionMenu = {
  moduleData: {
    moduleId: UI.Modules.QUEUE,
    subId: 'bulk',
  },
  actions: QueueBulkActions,
};
