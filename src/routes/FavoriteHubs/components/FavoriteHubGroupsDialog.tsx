import * as React from 'react';
import { useNavigate } from 'react-router';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import RouteModal from '@/components/semantic/RouteModal';
import Button from '@/components/semantic/Button';
import { ActionMenu } from '@/components/action-menu';
import IconConstants from '@/constants/IconConstants';
import FavoriteHubConstants from '@/constants/FavoriteHubConstants';
import ModalRouteDecorator, {
  ModalRouteDecoratorChildProps,
} from '@/decorators/ModalRouteDecorator';
import DataProviderDecorator, {
  DataProviderDecoratorChildProps,
} from '@/decorators/DataProviderDecorator';
import { FavoriteHubGroupActionMenu } from '@/actions/ui/favorite-hub';

interface FavoriteHubGroupsDialogProps {
  favT: UI.ModuleTranslator;
}

interface DataProps extends DataProviderDecoratorChildProps {
  groups: API.FavoriteHubGroup[];
}

type Props = FavoriteHubGroupsDialogProps & ModalRouteDecoratorChildProps;

const FavoriteHubGroupsDialog: React.FC<Props & DataProps> = ({ favT, groups }) => {
  const navigate = useNavigate();
  const { t, translate } = favT;
  return (
    <RouteModal
      className="fav-hub-groups"
      title={translate('Favorite hub groups')}
      closable={true}
      icon={IconConstants.FOLDER}
    >
      <p>
        {t(
          'groupsHelp',
          'Settings of the group are used for all hubs in it, unless the hub has its own value',
        )}
      </p>
      {!!groups.length && (
        <div className="ui relaxed list">
          {groups
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((group) => (
              <div key={group.id} className="item">
                <ActionMenu
                  caption={group.name}
                  actions={FavoriteHubGroupActionMenu}
                  itemData={group}
                />
              </div>
            ))}
        </div>
      )}
      <Button
        icon={IconConstants.CREATE}
        caption={translate('Add group')}
        onClick={() => navigate('/favorite-hubs/group-entries')}
      />
    </RouteModal>
  );
};

export default ModalRouteDecorator<FavoriteHubGroupsDialogProps>(
  DataProviderDecorator<Props, DataProps>(FavoriteHubGroupsDialog, {
    urls: {
      groups: FavoriteHubConstants.GROUPS_URL,
    },
    onSocketConnected: (addSocketListener, { assignData }) => {
      addSocketListener<API.FavoriteHubGroup[]>(
        FavoriteHubConstants.MODULE_URL,
        FavoriteHubConstants.GROUPS_UPDATED,
        (groups) => assignData({ groups }),
      );
    },
  }),
  'groups',
);
