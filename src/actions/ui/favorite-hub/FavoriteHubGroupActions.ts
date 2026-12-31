import FavoriteHubConstants from '@/constants/FavoriteHubConstants';
import IconConstants from '@/constants/IconConstants';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

type Handler = UI.ActionHandler<API.FavoriteHubGroup>;

const handleEdit: Handler = ({ itemData: group, navigate }) => {
  navigate(`/favorite-hubs/group-entries/${group.id}`);
};

const handleRemove: Handler = ({ itemData: group, socket }) => {
  return socket.delete(`${FavoriteHubConstants.GROUPS_URL}/${group.id}`);
};

const FavoriteHubGroupActions: UI.ActionListType<API.FavoriteHubGroup> = {
  edit: {
    id: 'edit',
    displayName: 'Edit',
    access: API.AccessEnum.FAVORITE_HUBS_EDIT,
    icon: IconConstants.EDIT,
    handler: handleEdit,
  },
  remove: {
    id: 'remove',
    displayName: 'Remove',
    access: API.AccessEnum.FAVORITE_HUBS_EDIT,
    icon: IconConstants.REMOVE,
    confirmation: {
      content:
        'Are you sure that you want to remove the group {{item.name}}? The hubs in it will not be removed.',
      approveCaption: 'Remove group',
      rejectCaption: `Don't remove`,
    },
    handler: handleRemove,
  },
};

export const FavoriteHubGroupActionMenu = {
  moduleData: {
    moduleId: UI.Modules.FAVORITE_HUBS,
    subId: 'group',
  },
  actions: FavoriteHubGroupActions,
};
