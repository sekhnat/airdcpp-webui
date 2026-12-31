import * as React from 'react';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import Form, { FormFieldSettingHandler, FormSaveHandler } from '@/components/form/Form';
import RouteModal from '@/components/semantic/RouteModal';
import IconConstants from '@/constants/IconConstants';
import FavoriteHubConstants from '@/constants/FavoriteHubConstants';
import ModalRouteDecorator, {
  ModalRouteDecoratorChildProps,
} from '@/decorators/ModalRouteDecorator';
import DataProviderDecorator, {
  DataProviderDecoratorChildProps,
} from '@/decorators/DataProviderDecorator';
import { translateForm } from '@/utils/FormUtils';

import {
  fromHubSettingsFormValue,
  HubSettingFields,
  HubSettingsFormValue,
  setHubSettingFieldOptions,
  toHubSettingsFormValue,
} from './HubSettingFields';

const Fields: UI.FormFieldDefinition[] = [
  {
    key: 'group',
    title: 'Group',
    type: API.SettingTypeEnum.STRUCT,
    definitions: [
      {
        key: 'name',
        title: 'Name',
        type: API.SettingTypeEnum.STRING,
      },
    ],
  },
  ...HubSettingFields,
];

interface Entry extends HubSettingsFormValue {
  group: Pick<API.FavoriteHubGroup, 'name'>;
}

interface FavoriteHubGroupDialogProps {
  favT: UI.ModuleTranslator;
}

interface DataProps extends DataProviderDecoratorChildProps {
  group?: API.FavoriteHubGroup;
}

type Props = FavoriteHubGroupDialogProps & ModalRouteDecoratorChildProps;

const FavoriteHubGroupDialog: React.FC<Props & DataProps> = ({ favT, group, socket }) => {
  const { translate } = favT;
  const formRef = React.useRef<Form<Entry>>(null);

  const formDefinitions = React.useMemo(() => translateForm(Fields, favT), []);
  const formValue = React.useMemo<Entry | undefined>(
    () => (group ? { group, ...toHubSettingsFormValue(group) } : undefined),
    [],
  );
  const nullOption = React.useMemo<UI.FormOption<string>>(
    () => ({
      value: 'null',
      text: translate('Global default'),
    }),
    [],
  );

  const onSave: FormSaveHandler<Entry> = (changedFields) => {
    const data = {
      ...changedFields.group,
      ...fromHubSettingsFormValue(changedFields),
    };

    if (!group) {
      return socket.post(FavoriteHubConstants.GROUPS_URL, data);
    }

    return socket.patch(`${FavoriteHubConstants.GROUPS_URL}/${group.id}`, data);
  };

  const onFieldSetting: FormFieldSettingHandler<Entry> = (id, fieldOptions) => {
    setHubSettingFieldOptions(id, fieldOptions, nullOption);
  };

  return (
    <RouteModal
      className="fav-hub-group"
      title={translate(group ? 'Edit favorite hub group' : 'Add favorite hub group')}
      onApprove={() => formRef.current!.save()}
      closable={false}
      icon={IconConstants.FOLDER}
    >
      <Form<Entry>
        ref={formRef}
        onFieldSetting={onFieldSetting}
        onSave={onSave}
        fieldDefinitions={formDefinitions}
        sourceValue={formValue}
      />
    </RouteModal>
  );
};

export default ModalRouteDecorator<FavoriteHubGroupDialogProps>(
  DataProviderDecorator<Props, DataProps>(FavoriteHubGroupDialog, {
    urls: {
      group: ({ params }, socket) => {
        if (!params.groupId) {
          return Promise.resolve(undefined);
        }

        return socket.get(`${FavoriteHubConstants.GROUPS_URL}/${params.groupId}`);
      },
    },
  }),
  'group-entries/:groupId?',
);
