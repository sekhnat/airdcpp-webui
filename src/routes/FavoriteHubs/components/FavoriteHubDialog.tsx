import { useMemo, useRef } from 'react';
import RouteModal from '@/components/semantic/RouteModal';

import ModalRouteDecorator, {
  ModalRouteDecoratorChildProps,
} from '@/decorators/ModalRouteDecorator';

import ShareProfileConstants from '@/constants/ShareProfileConstants';
import FavoriteHubConstants from '@/constants/FavoriteHubConstants';

import ShareProfileDecorator, {
  ShareProfileDecoratorChildProps,
} from '@/decorators/ShareProfileDecorator';
import IconConstants from '@/constants/IconConstants';

import t from '@/utils/tcomb-form';

import Form, {
  FormFieldChangeHandler,
  FormFieldSettingHandler,
  FormSaveHandler,
} from '@/components/form/Form';
import { normalizeEnumValue, intTransformer, translateForm } from '@/utils/FormUtils';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import { FavoriteHubEntry } from '@/types/api';
import {
  fromHubSettingsFormValue,
  HubSettingFields,
  HubSettingsFormValue,
  setHubSettingFieldOptions,
  toHubSettingsFormValue,
} from './HubSettingFields';
import { profileToEnumValue } from '@/utils/ShareProfileUtils';
import { Formatter, useFormatter } from '@/context/FormatterContext';

const Fields: UI.FormFieldDefinition[] = [
  {
    key: 'generic',
    title: 'Hub properties',
    type: API.SettingTypeEnum.STRUCT,
    definitions: [
      {
        key: 'name',
        title: 'Name',
        type: API.SettingTypeEnum.STRING,
      },
      {
        key: 'hub_url',
        title: 'Hub URL',
        type: API.SettingTypeEnum.STRING,
      },
      {
        key: 'hub_description',
        title: 'Hub description',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
      {
        key: 'share_profile',
        title: 'Share profile',
        type: API.SettingTypeEnum.NUMBER,
        // eslint-disable-next-line max-len
        help: 'Custom share profiles can be selected only after entering an ADC hub address (starting with adc:// or adcs://)',
        optional: true,
      },
      {
        key: 'group',
        title: 'Group',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
      {
        key: 'auto_connect',
        title: 'Auto connect',
        type: API.SettingTypeEnum.BOOLEAN,
      },
    ],
  },
  ...HubSettingFields,
];

interface Entry extends HubSettingsFormValue {
  generic: Pick<
    FavoriteHubEntry,
    'name' | 'hub_url' | 'hub_description' | 'auto_connect' | 'share_profile' | 'group'
  >;
}

const toFormEntry = (entry?: API.FavoriteHubEntry): Entry | undefined => {
  if (!entry) {
    return undefined;
  }

  return {
    generic: entry,
    ...toHubSettingsFormValue(entry),
  };
};

const toFavoriteHub = (
  entry: RecursivePartial<Entry>,
): RecursivePartial<API.FavoriteHubEntry> => {
  return {
    ...entry.generic,
    ...fromHubSettingsFormValue(entry),
  };
};

const isAdcHub = (hubUrl?: string) =>
  !!hubUrl && (hubUrl.startsWith('adc://') || hubUrl.startsWith('adcs://'));

// Get selection values for the profiles field
const getFieldProfiles = (
  profiles: API.ShareProfile[],
  url: string | undefined,
  formatter: Formatter,
): UI.FormOption[] => {
  return profiles
    .filter((p) => isAdcHub(url) || p.id === ShareProfileConstants.HIDDEN_PROFILE_ID)
    .map((p) => profileToEnumValue(p, formatter))
    .map(normalizeEnumValue);
};

interface FavoriteHubDialogProps {
  favT: UI.ModuleTranslator;
}

interface DataProps {
  hubEntry?: API.FavoriteHubEntry;
  groups: API.FavoriteHubGroup[];
}

type Props = FavoriteHubDialogProps &
  DataProps &
  ShareProfileDecoratorChildProps &
  ModalRouteDecoratorChildProps;

const FavoriteHubDialog: React.FC<Props> = ({
  hubEntry,
  groups,
  favT,
  profiles,
  socket,
}) => {
  const formatter = useFormatter();

  const formValue = useMemo<Entry | undefined>(() => toFormEntry(hubEntry), []);
  const formDefinitions = useMemo<UI.FormFieldDefinition[]>(
    () => translateForm(Fields, favT),
    [],
  );
  const nullOption = useMemo<UI.FormOption<string>>(
    () => ({
      value: 'null',
      text: favT.translate('Global default'),
    }),
    [],
  );

  const isNew = !hubEntry;

  const formRef = useRef<Form<Entry>>(null);

  const onFieldChanged: FormFieldChangeHandler<Entry> = (id, value, hasChanges) => {
    if (id.includes('hub_url')) {
      if (
        !isAdcHub(value.generic!.hub_url) &&
        value.share_profile !== ShareProfileConstants.HIDDEN_PROFILE_ID
      ) {
        // Reset share profile
        return Promise.resolve({
          share_profile: null,
        });
      }
    }

    return null;
  };

  const handleSave = () => {
    return formRef.current!.save();
  };

  const onSave: FormSaveHandler<Entry> = (changedFields) => {
    const updatedEntryFields = toFavoriteHub(changedFields);
    if (isNew) {
      return socket.post(FavoriteHubConstants.HUBS_URL, updatedEntryFields);
    }

    return socket.patch(
      `${FavoriteHubConstants.HUBS_URL}/${hubEntry.id}`,
      updatedEntryFields,
    );
  };

  const onFieldSetting: FormFieldSettingHandler<Entry> = (
    id,
    fieldOptions,
    formValue,
  ) => {
    if (id === 'share_profile') {
      const hubUrl = formValue.generic ? formValue.generic.hub_url : undefined;

      // Since the options are added dynamically based on the URL protocol, they must be
      // normalized to use the tcomb format
      Object.assign(fieldOptions, {
        nullOption,
        factory: t.form.Select,
        options: getFieldProfiles(profiles, hubUrl, formatter),
        transformer: intTransformer,
      });
    } else if (id === 'group') {
      Object.assign(fieldOptions, {
        nullOption: {
          value: '',
          text: favT.translate('No group'),
        },
        factory: t.form.Select,
        options: groups.map(({ name }) => ({ value: name, text: name })),
      });
    } else {
      setHubSettingFieldOptions(id, fieldOptions, nullOption);
    }
  };

  const { translate } = favT;
  const title = translate(isNew ? 'Add favorite hub' : 'Edit favorite hub');
  return (
    <RouteModal
      className="fav-hub"
      title={title}
      onApprove={handleSave}
      closable={false}
      icon={IconConstants.FAVORITE}
    >
      <Form<Entry>
        ref={formRef}
        onFieldChanged={onFieldChanged}
        onFieldSetting={onFieldSetting}
        onSave={onSave}
        fieldDefinitions={formDefinitions}
        sourceValue={formValue}
      />
    </RouteModal>
  );
};

export default ModalRouteDecorator<FavoriteHubDialogProps>(
  ShareProfileDecorator(FavoriteHubDialog, true, {
    urls: {
      groups: FavoriteHubConstants.GROUPS_URL,
      hubEntry: ({ params }, socket) => {
        if (!params.entryId) {
          return Promise.resolve(undefined);
        }

        return socket.get(`${FavoriteHubConstants.HUBS_URL}/${params.entryId}`);
      },
    },
  }),
  'entries/:entryId?',
);
