import { default as QueueConstants, StatusEnum } from '@/constants/QueueConstants';

import IconConstants from '@/constants/IconConstants';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import { APISocket } from '@/services/SocketService';
import { searchForeground } from '@/utils/SearchUtils';
import { pauseBundle, recheckBundle, removeBundle } from '@/services/api/QueueApi';

const HOUR = 60 * 60;

export const PausePresets = [
  { id: 'pause1h', displayName: '1 hour', seconds: HOUR },
  { id: 'pause4h', displayName: '4 hours', seconds: 4 * HOUR },
  { id: 'pause12h', displayName: '12 hours', seconds: 12 * HOUR },
  { id: 'pause1d', displayName: '1 day', seconds: 24 * HOUR },
  { id: 'pause1w', displayName: '1 week', seconds: 7 * 24 * HOUR },
];

type Filter = UI.ActionFilter<API.QueueBundle>;
const bundleValidationFailed: Filter = ({ itemData: bundle }) =>
  bundle.status.id === StatusEnum.COMPLETION_VALIDATION_ERROR;
const itemNotFinished: Filter = ({ itemData: bundle }) => bundle.time_finished === 0;
const isDirectoryBundle: Filter = ({ itemData: bundle }) =>
  bundle.type.id === 'directory';
const hasSources: Filter = (data) =>
  data.itemData.sources.total > 0 && itemNotFinished(data);

const notRechecking: Filter = ({ itemData: bundle }) =>
  bundle.status.id !== StatusEnum.RECHECK;
const isUnfinishedDirectory: Filter = (data) =>
  isDirectoryBundle(data) && itemNotFinished(data);
const hasOfflineSources: Filter = (data) =>
  hasSources(data) && data.itemData.sources.online < data.itemData.sources.total;

const shareBundle = (
  socket: APISocket,
  bundle: API.QueueBundle,
  skipValidation: boolean,
) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/share`, {
    skip_validation: skipValidation,
  });
};

// Handlers
type Handler = UI.ActionHandler<API.QueueBundle>;

const handleRescan: Handler = ({ itemData: bundle, socket }) => {
  return shareBundle(socket, bundle, false);
};

const handleForceShare: Handler = ({ itemData: bundle, socket }) => {
  return shareBundle(socket, bundle, true);
};

const handleRemoveBundle: Handler = ({ itemData: bundle, socket }, removeFinished) => {
  return removeBundle(bundle, !!removeFinished, socket);
};

const createPauseHandler = (duration: number): Handler => {
  return ({ itemData: bundle, socket }) => pauseBundle(bundle, duration, socket);
};

const handlePauseCustom: Handler = ({ itemData: bundle, socket }, hours) => {
  return pauseBundle(bundle, Math.round(Number(hours) * HOUR), socket);
};

const handleRecheck: Handler = ({ itemData: bundle, socket }) => {
  return recheckBundle(bundle, socket);
};

const handleSequential: Handler = ({ itemData: bundle, socket }) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/sequential`, {
    enabled: !bundle.sequential,
  });
};

const handleSlowDisconnect: Handler = ({ itemData: bundle, socket }) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/slow_disconnect`, {
    enabled: !bundle.slow_disconnect,
  });
};

const handleRemoveOfflineSources: Handler = ({ itemData: bundle, socket }) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/sources/remove_offline`);
};

const handleSearch: Handler = ({ itemData: bundle, location, navigate }) => {
  return searchForeground(bundle, location, navigate);
};

const handleSearchBundleAlternates: Handler = ({ itemData: bundle, socket }) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/search`);
};

const handleSources: Handler = ({ itemData, navigate }) => {
  navigate(`sources/${itemData.id}`);
};

const handleContent: Handler = ({ itemData, navigate }) => {
  navigate(`content/${itemData.id}`);
};

export const QueueBundleViewSourcesAction = {
  id: 'sources',
  displayName: 'Manage sources...',
  icon: IconConstants.USER,
  filter: hasSources,
  handler: handleSources,
};

export const QueueBundleViewContentAction = {
  id: 'content',
  displayName: 'Manage files...',
  icon: IconConstants.FILE,
  filter: isDirectoryBundle,
  handler: handleContent,
};

export const QueueBundleSearchAction = {
  id: 'search',
  displayName: 'Search (foreground)',
  icon: IconConstants.SEARCH,
  handler: handleSearch,
};

export const QueueBundleSearchAlternatesAction = {
  id: 'searchAlternates',
  displayName: 'Search for alternates',
  icon: IconConstants.SEARCH_ALTERNATES,
  filter: itemNotFinished,
  handler: handleSearchBundleAlternates,
  notifications: {
    onSuccess: 'The bundle {{item.name}} was searched for alternates',
  },
};

export const QueueBundleRemoveAction = {
  id: 'remove',
  displayName: 'Remove',
  access: API.AccessEnum.QUEUE_EDIT,
  icon: IconConstants.REMOVE,
  confirmation: {
    content: 'Are you sure that you want to remove the bundle {{item.name}}?',
    approveCaption: 'Remove bundle',
    rejectCaption: `Don't remove`,
    checkboxCaption: 'Remove finished files',
  },
  handler: handleRemoveBundle,
};

export const QueueBundleRescanAction = {
  id: 'rescan',
  displayName: 'Rescan for errors',
  access: API.AccessEnum.QUEUE_EDIT,
  icon: IconConstants.REFRESH_COLORED,
  filter: bundleValidationFailed,
  handler: handleRescan,
};

export const QueueBundleForceShareAction = {
  id: 'forceShare',
  displayName: 'Force in share',
  access: API.AccessEnum.QUEUE_EDIT,
  icon: IconConstants.ERROR,
  filter: bundleValidationFailed,
  handler: handleForceShare,
};

export const QueueBundlePauseCustomAction = {
  id: 'pauseCustom',
  displayName: 'Pause for custom time...',
  access: API.AccessEnum.QUEUE_EDIT,
  filter: itemNotFinished,
  input: {
    content: 'Pause the bundle {{item.name}} for the given number of hours',
    approveCaption: 'Pause',
    inputProps: {
      type: 'number',
      min: 0.1,
      step: 0.1,
      required: true,
      placeholder: 'Hours',
    },
  },
  handler: handlePauseCustom,
};

const PauseActions = PausePresets.reduce(
  (reduced, { id, displayName, seconds }) => {
    reduced[id] = {
      id,
      displayName,
      access: API.AccessEnum.QUEUE_EDIT,
      filter: itemNotFinished,
      handler: createPauseHandler(seconds),
    };

    return reduced;
  },
  {} as UI.ChildActionListType<API.QueueBundle, void>,
);

export const QueueBundleSequentialAction = {
  id: 'sequential',
  displayName: 'Download files in order',
  access: API.AccessEnum.QUEUE_EDIT,
  filter: isUnfinishedDirectory,
  checked: (bundle: API.QueueBundle) => bundle.sequential,
  handler: handleSequential,
};

export const QueueBundleSlowDisconnectAction = {
  id: 'slowDisconnect',
  displayName: 'Drop slow sources',
  access: API.AccessEnum.QUEUE_EDIT,
  filter: itemNotFinished,
  checked: (bundle: API.QueueBundle) => bundle.slow_disconnect,
  handler: handleSlowDisconnect,
};

export const QueueBundleRemoveOfflineSourcesAction = {
  id: 'removeOfflineSources',
  displayName: 'Remove offline sources',
  access: API.AccessEnum.QUEUE_EDIT,
  icon: IconConstants.OFFLINE,
  filter: hasOfflineSources,
  handler: handleRemoveOfflineSources,
  notifications: {
    onSuccess: '{{result.count}} sources were removed',
  },
};

export const QueueBundleRecheckAction = {
  id: 'recheck',
  displayName: 'Recheck integrity',
  access: API.AccessEnum.QUEUE_EDIT,
  icon: IconConstants.REFRESH_COLORED,
  filter: notRechecking,
  handler: handleRecheck,
};

const QueueBundleActions: UI.ActionListType<API.QueueBundle> = {
  sources: QueueBundleViewSourcesAction,
  content: QueueBundleViewContentAction,
  divider: null,
  search: QueueBundleSearchAction,
  searchAlternates: QueueBundleSearchAlternatesAction,
  divider2: null,
  pauseFor: {
    id: 'pauseFor',
    displayName: 'Pause for',
    icon: IconConstants.PAUSE,
    children: {
      ...PauseActions,
      custom: QueueBundlePauseCustomAction,
    },
  },
  sequential: QueueBundleSequentialAction,
  slowDisconnect: QueueBundleSlowDisconnectAction,
  removeOfflineSources: QueueBundleRemoveOfflineSourcesAction,
  recheck: QueueBundleRecheckAction,
  divider4: null,
  remove: QueueBundleRemoveAction,
  divider3: null,
  rescan: QueueBundleRescanAction,
  forceShare: QueueBundleForceShareAction,
};

export const QueueBundleActionModule = {
  moduleId: UI.Modules.QUEUE,
  subId: 'bundle',
};

export const QueueBundleActionMenu = {
  moduleData: QueueBundleActionModule,
  actions: QueueBundleActions,
} as UI.ModuleActions<API.QueueBundle>;
