import * as React from 'react';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import Dropdown from '@/components/semantic/Dropdown';
import MenuItemLink from '@/components/semantic/MenuItemLink';
import IconConstants from '@/constants/IconConstants';
import ShareProfileDecorator, {
  ShareProfileDecoratorChildProps,
} from '@/decorators/ShareProfileDecorator';
import { useSessionStoreProperty } from '@/context/SessionStoreContext';
import { useSocket } from '@/context/SocketContext';
import { diffFilelist, reloadFilelist } from '@/services/api/FilelistApi';
import { runBackgroundSocketAction } from '@/utils/ActionUtils';

interface FilelistCompareMenuProps {
  filelist: API.FilelistSession;
  sessionT: UI.ModuleTranslator;
}

const isOwnList = (filelist: API.FilelistSession) => filelist.user.flags.includes('self');

// Partial lists of other users can't be compared because their content isn't fully known
export const isComparable = (filelist: API.FilelistSession) =>
  isOwnList(filelist) || !filelist.partial_list;

const FilelistCompareMenu: React.FC<
  FilelistCompareMenuProps & ShareProfileDecoratorChildProps
> = ({ filelist, sessionT, profiles }) => {
  const socket = useSocket();
  const sessions = useSessionStoreProperty((state) => state.filelists.sessions);

  const otherLists = (sessions || []).filter(
    (session: API.FilelistSession) =>
      session.id !== filelist.id && !isOwnList(session) && isComparable(session),
  );
  const ownProfiles = isOwnList(filelist) ? [] : profiles;

  const run = (action: () => Promise<any>) =>
    runBackgroundSocketAction(action, sessionT.plainT);

  return (
    <Dropdown
      className="compare top right pointing"
      caption={sessionT.translate('Compare')}
    >
      <div className="header">{sessionT.translate('Hide files that exist in')}</div>
      {ownProfiles.map((profile) => (
        <MenuItemLink
          key={`profile-${profile.id}`}
          icon={IconConstants.FILELISTS_COLORED}
          onClick={() =>
            run(() => diffFilelist(filelist, { share_profile: profile.id }, socket))
          }
        >
          {`${sessionT.translate('Own share')}: ${profile.str}`}
        </MenuItemLink>
      ))}
      {otherLists.map((session: API.FilelistSession) => (
        <MenuItemLink
          key={session.id}
          icon={IconConstants.USER}
          onClick={() =>
            run(() => diffFilelist(filelist, { filelist_id: session.id }, socket))
          }
        >
          {session.user.nicks}
        </MenuItemLink>
      ))}
      {!ownProfiles.length && !otherLists.length && (
        <MenuItemLink onClick={() => {}} disabled={true}>
          {sessionT.translate('No other full filelists are open')}
        </MenuItemLink>
      )}
      <div className="ui divider" />
      <MenuItemLink
        icon={IconConstants.RELOAD}
        onClick={() => run(() => reloadFilelist(filelist, socket))}
      >
        {sessionT.translate('Show all files')}
      </MenuItemLink>
    </Dropdown>
  );
};

export default ShareProfileDecorator<FilelistCompareMenuProps>(
  FilelistCompareMenu,
  false,
  {
    urls: {},
    loaderText: null,
  } as any,
);
