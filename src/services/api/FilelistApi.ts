import FilelistConstants from '@/constants/FilelistConstants';

import { createFileBundle } from './QueueApi';

import * as API from '@/types/api';
import * as UI from '@/types/ui';
import { APISocket } from '../SocketService';

export const filelistDownloadHandler: UI.DownloadHandler<API.FilelistItem> = (
  { itemInfo, user },
  downloadData,
  socket,
) => {
  const data = {
    user,
    ...downloadData,
  };

  if (itemInfo.type.id === 'file') {
    // File
    const { tth, size, time } = itemInfo;
    return createFileBundle(
      {
        ...data,
        tth,
        size,
        time,
      },
      socket,
    );
  }

  // Directory
  const directoryData = {
    ...data,
    list_path: itemInfo.path,
  };
  return socket.post(FilelistConstants.DIRECTORY_DOWNLOADS_URL, directoryData);
};

const MAX_SEARCH_RESULTS = 100;

// Returns paths of the directories containing matching items
export const searchFilelist = (
  filelist: API.FilelistSession,
  pattern: string,
  socket: APISocket,
) => {
  return socket.post<API.FilelistSearchResponse>(
    `${FilelistConstants.SESSIONS_URL}/${filelist.id}/search`,
    {
      query: { pattern },
      options: { max_results: MAX_SEARCH_RESULTS },
    },
  );
};

// Removes files that exist in the other list
export const diffFilelist = (
  filelist: API.FilelistSession,
  compareTo: { share_profile: number } | { filelist_id: string },
  socket: APISocket,
) => {
  return socket.post(`${FilelistConstants.SESSIONS_URL}/${filelist.id}/diff`, compareTo);
};

export const reloadFilelist = (filelist: API.FilelistSession, socket: APISocket) => {
  return socket.post(`${FilelistConstants.SESSIONS_URL}/${filelist.id}/reload`);
};

export const matchFilelistQueue = (
  user: { cid: string; hub_url?: string },
  directory: string | undefined,
  socket: APISocket,
) => {
  return socket.post(FilelistConstants.MATCH_QUEUE_URL, {
    user: {
      cid: user.cid,
      hub_url: user.hub_url,
    },
    directory,
  });
};

export const changeFilelistHubUrl = (
  filelist: API.FilelistSession,
  hubUrl: string,
  socket: APISocket,
) => {
  return socket.patch(`${FilelistConstants.SESSIONS_URL}/${filelist.id}`, {
    hub_url: hubUrl,
  });
};

export const changeFilelistShareProfile = (
  filelist: API.FilelistSession,
  shareProfileId: number,
  socket: APISocket,
) => {
  return socket.patch(`${FilelistConstants.SESSIONS_URL}/${filelist.id}`, {
    share_profile: shareProfileId,
  });
};

export const changeFilelistDirectory = (
  filelist: API.FilelistSession,
  path: string,
  socket: APISocket,
) => {
  return socket.post(`${FilelistConstants.SESSIONS_URL}/${filelist.id}/directory`, {
    list_path: path,
  });
};
