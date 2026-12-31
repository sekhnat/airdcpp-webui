import * as React from 'react';

import DataProviderDecorator, {
  DataProviderDecoratorChildProps,
} from '@/decorators/DataProviderDecorator';

import { QueueBundleSourceActionMenu } from '@/actions/ui/queue/QueueBundleSourceActions';
import QueueConstants from '@/constants/QueueConstants';

import { useFormatter } from '@/context/FormatterContext';

import { ActionMenu, UserMenu } from '@/components/action-menu';
import Button from '@/components/semantic/Button';
import { runBackgroundSocketAction } from '@/utils/ActionUtils';
import { useSession } from '@/context/AppStoreContext';
import { useSocket } from '@/context/SocketContext';
import { hasAccess } from '@/utils/AuthUtils';
import { UserFileActions } from '@/actions/ui/user/UserActions';
import MenuConstants from '@/constants/MenuConstants';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

interface SourceProps {
  bundle: API.QueueBundle;
  source: API.QueueBundleSource;
  t: UI.TranslateF;
}

const Source: React.FC<SourceProps> = ({ source, bundle, t }) => {
  const { formatSize, formatSpeed } = useFormatter();
  return (
    <tr>
      <td className="user dropdown">
        <UserMenu
          userIcon={true}
          user={source.user}
          ids={UserFileActions}
          contextElement=".sources > table"
          remoteMenuId={MenuConstants.HINTED_USER}
        >
          <ActionMenu
            actions={QueueBundleSourceActionMenu}
            itemData={source}
            entity={bundle}
          />
        </UserMenu>
      </td>
      <td className="hubs">{source.user.hub_names}</td>
      <td className="speed">{source.last_speed > 0 && formatSpeed(source.last_speed)}</td>
      <td className="files">{source.files}</td>
      <td className="size">{formatSize(source.size)}</td>
    </tr>
  );
};

const userSort = (a: API.QueueBundleSource, b: API.QueueBundleSource) =>
  a.user.nicks.localeCompare(b.user.nicks);

interface BadSourcesProps {
  bundle: API.QueueBundle;
  badSources: API.QueueBadSource[];
  queueT: UI.ModuleTranslator;
}

// Sources that were removed by the user or because of errors
const BadSources: React.FC<BadSourcesProps> = ({ bundle, badSources, queueT }) => {
  const { translate } = queueT;
  const socket = useSocket();
  const session = useSession();

  const handleReadd = (source: API.QueueBadSource) => {
    const url = `${QueueConstants.BUNDLES_URL}/${bundle.id}/sources/bad/${source.user.cid}/readd`;
    runBackgroundSocketAction(() => socket.post(url), queueT.plainT);
  };

  return (
    <>
      <h2>{translate('Removed sources')}</h2>
      <table className="ui striped table">
        <thead>
          <tr>
            <th>{translate('User')}</th>
            <th>{translate('Hubs')}</th>
            <th>{translate('Reason')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {badSources.map((source) => (
            <tr key={source.user.cid}>
              <td>{source.user.nicks}</td>
              <td className="hubs">{source.user.hub_names}</td>
              <td>{source.error}</td>
              <td>
                {hasAccess(session, API.AccessEnum.QUEUE_EDIT) && (
                  <Button
                    className="mini"
                    caption={translate('Re-add')}
                    onClick={() => handleReadd(source)}
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
};

interface BundleSourceTableProps {
  bundle: API.QueueBundle;
  queueT: UI.ModuleTranslator;
}

interface BundleSourceTableDataProps extends DataProviderDecoratorChildProps {
  sources: API.QueueBundleSource[];
  badSources: API.QueueBadSource[];
}

const BundleSourceTable: React.FC<
  BundleSourceTableProps & BundleSourceTableDataProps
> = ({ sources, badSources, bundle, queueT }) => {
  const { translate } = queueT;

  return (
    <div className="sources">
      <h2>{translate('Sources')}</h2>
      <table className="ui striped table">
        <thead>
          <tr>
            <th>{translate('User')}</th>
            <th>{translate('Hubs')}</th>
            <th>{translate('Last known speed')}</th>
            <th>{translate('Files')}</th>
            <th>{translate('Size')}</th>
          </tr>
        </thead>
        <tbody>
          {sources
            .slice()
            .sort(userSort)
            .map((source) => (
              <Source
                key={source.user.cid}
                source={source}
                bundle={bundle}
                t={queueT.plainT}
              />
            ))}
        </tbody>
      </table>
      {!!badSources.length && (
        <BadSources bundle={bundle} badSources={badSources} queueT={queueT} />
      )}
    </div>
  );
};

export default DataProviderDecorator<BundleSourceTableProps, BundleSourceTableDataProps>(
  BundleSourceTable,
  {
    urls: {
      sources: ({ bundle }, socket) =>
        socket.get(`${QueueConstants.BUNDLES_URL}/${bundle.id}/sources`),
      badSources: ({ bundle }, socket) =>
        socket.get(`${QueueConstants.BUNDLES_URL}/${bundle.id}/sources/bad`),
    },
    onSocketConnected: (addSocketListener, { refetchData, props }) => {
      addSocketListener<API.QueueBundle>(
        QueueConstants.MODULE_URL,
        QueueConstants.BUNDLE_SOURCES,
        (data) => {
          // Avoid flickering when there are many bundles running
          if (data.id === props.bundle.id) {
            refetchData();
          }
        },
      );
    },
  },
);
