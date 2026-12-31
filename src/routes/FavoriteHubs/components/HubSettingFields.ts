import * as API from '@/types/api';
import * as UI from '@/types/ui';

import { IndeterminateCheckboxField } from '@/components/form/fields/IndeterminateCheckboxField';
import { intTransformer } from '@/utils/FormUtils';

const ConnectivityModeOptions: API.SettingEnumOption[] = [
  {
    id: API.ConnectivityModeEnum.DISABLED,
    name: 'Disabled',
  },
  {
    id: API.ConnectivityModeEnum.ACTIVE_MODE,
    name: 'Active mode',
  },
  {
    id: API.ConnectivityModeEnum.PASSIVE_MODE,
    name: 'Passive mode',
  },
];

// Settings that are common for favorite hubs and hub groups
export const HubSettingFields: UI.FormFieldDefinition[] = [
  {
    key: 'user',
    title: 'User setting overrides',
    type: API.SettingTypeEnum.STRUCT,
    definitions: [
      {
        key: 'nick',
        title: 'Nick',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
      {
        key: 'user_description',
        title: 'User description',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
      {
        key: 'email',
        title: 'Email',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
    ],
  },
  {
    key: 'connectivityV4',
    title: 'Connectivity setting overrides (IPv4)',
    type: API.SettingTypeEnum.STRUCT,
    definitions: [
      {
        key: 'connection_mode_v4',
        title: 'Connectivity mode',
        type: API.SettingTypeEnum.NUMBER,
        optional: true,
        options: ConnectivityModeOptions,
      },
      {
        key: 'connection_ip_v4',
        title: 'IP address',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
    ],
  },
  {
    key: 'connectivityV6',
    title: 'Connectivity setting overrides (IPv6)',
    type: API.SettingTypeEnum.STRUCT,
    definitions: [
      {
        key: 'connection_mode_v6',
        title: 'Connectivity mode',
        type: API.SettingTypeEnum.NUMBER,
        optional: true,
        options: ConnectivityModeOptions,
      },
      {
        key: 'connection_ip_v6',
        title: 'IP address',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
    ],
  },
  {
    key: 'misc',
    title: 'Miscellaneous overrides',
    type: API.SettingTypeEnum.STRUCT,
    definitions: [
      {
        key: 'use_main_chat_notify',
        title: 'Use chat notification',
        type: API.SettingTypeEnum.BOOLEAN,
        optional: true,
      },
      {
        key: 'show_joins',
        title: 'Show joins/parts',
        type: API.SettingTypeEnum.BOOLEAN,
        optional: true,
      },
      {
        key: 'fav_show_joins',
        title: 'Show joins/parts of favorite users',
        type: API.SettingTypeEnum.BOOLEAN,
        optional: true,
      },
      {
        key: 'log_main',
        title: 'Log main chat',
        type: API.SettingTypeEnum.BOOLEAN,
        optional: true,
      },
      {
        key: 'search_interval',
        title: 'Minimum search interval (seconds)',
        type: API.SettingTypeEnum.NUMBER,
        optional: true,
        min: 5,
        max: 1000,
      },
      {
        key: 'nmdc_encoding',
        title: 'Encoding (NMDC hubs)',
        type: API.SettingTypeEnum.STRING,
        optional: true,
      },
      {
        key: 'away_message',
        title: 'Away message',
        type: API.SettingTypeEnum.TEXT,
        optional: true,
      },
    ],
  },
];

export interface HubSettingsFormValue extends UI.FormValueMap {
  user: Pick<API.HubSettingOverrides, 'nick' | 'user_description' | 'email'>;
  connectivityV4: Pick<
    API.HubSettingOverrides,
    'connection_mode_v4' | 'connection_ip_v4'
  >;
  connectivityV6: Pick<
    API.HubSettingOverrides,
    'connection_mode_v6' | 'connection_ip_v6'
  >;
  misc: Pick<
    API.HubSettingOverrides,
    | 'use_main_chat_notify'
    | 'show_joins'
    | 'fav_show_joins'
    | 'log_main'
    | 'search_interval'
    | 'nmdc_encoding'
    | 'away_message'
  >;
}

export const toHubSettingsFormValue = (
  settings: API.HubSettingOverrides,
): HubSettingsFormValue => ({
  user: settings,
  connectivityV4: settings,
  connectivityV6: settings,
  misc: settings,
});

export const fromHubSettingsFormValue = (
  value: RecursivePartial<HubSettingsFormValue>,
): Partial<API.HubSettingOverrides> => ({
  ...value.user,
  ...value.connectivityV4,
  ...value.connectivityV6,
  ...value.misc,
});

const TristateFields = [
  'use_main_chat_notify',
  'show_joins',
  'fav_show_joins',
  'log_main',
];

export const setHubSettingFieldOptions = (
  id: string,
  fieldOptions: object,
  nullOption: UI.FormOption<string>,
) => {
  if (id === 'connection_mode_v4' || id === 'connection_mode_v6') {
    Object.assign(fieldOptions, {
      nullOption,
      transformer: intTransformer,
    });
  } else if (TristateFields.includes(id)) {
    Object.assign(fieldOptions, {
      template: IndeterminateCheckboxField,
      transformer: {
        format: (value: boolean | null) => (value === undefined ? null : value),
        parse: (value: boolean | null) => value,
      },
    });
  }
};
