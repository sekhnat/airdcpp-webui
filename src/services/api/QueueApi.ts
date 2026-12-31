import * as API from '@/types/api';

import QueueConstants from '@/constants/QueueConstants';
import { APISocket } from '../SocketService';

export const createFileBundle = (
  data: API.QueueFileBundleDownloadData,
  socket: APISocket,
) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/file`, data);
};

export const setFilePriority = (
  file: API.QueueFile,
  priority: API.QueuePriorityEnum,
  socket: APISocket,
) => {
  return socket.post(`${QueueConstants.FILES_URL}/${file.id}/priority`, {
    priority,
  });
};

export const setBundlePriority = (
  bundle: API.QueueBundle,
  priority: API.QueuePriorityEnum,
  socket: APISocket,
) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/priority`, {
    priority,
  });
};

// Resume automatically after the given time (in seconds)
export const pauseBundle = (
  bundle: API.QueueBundle,
  duration: number,
  socket: APISocket,
) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/priority`, {
    priority: API.QueuePriorityEnum.PAUSED_FORCED,
    resume_time: Math.floor(Date.now() / 1000) + duration,
  });
};

export const recheckBundle = (bundle: API.QueueBundle, socket: APISocket) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/recheck`);
};

export const removeBundle = (
  bundle: API.QueueBundle,
  removeFinished: boolean,
  socket: APISocket,
) => {
  return socket.post(`${QueueConstants.BUNDLES_URL}/${bundle.id}/remove`, {
    remove_finished: removeFinished,
  });
};

export const removeQueueSource = (item: API.QueueSource, socket: APISocket) => {
  const { user } = item;
  return socket.delete(`${QueueConstants.SOURCES_URL}/${user.cid}`);
};
