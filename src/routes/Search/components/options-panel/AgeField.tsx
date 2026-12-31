import { useState } from 'react';
import * as React from 'react';

import tcomb from '@/utils/tcomb-form';

import * as UI from '@/types/ui';
import Input from '@/components/semantic/Input';
import { useTranslation } from 'react-i18next';
import { translate } from '@/utils/TranslationUtils';

const DAY = 24 * 60 * 60;

const AgeUnits = [
  { name: 'Days', seconds: DAY },
  { name: 'Weeks', seconds: 7 * DAY },
  { name: 'Months', seconds: 30 * DAY },
  { name: 'Years', seconds: 365 * DAY },
];

interface AgeFieldProps {
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  onChange: (age: number | null) => void;

  // Age in seconds
  value: number | null;
}

// Use the largest unit that can show the value without decimals
const getInitialUnitIndex = (value: number | null) => {
  if (!value) {
    return 0;
  }

  return AgeUnits.reduce(
    (result, { seconds }, index) => (value % seconds === 0 ? index : result),
    0,
  );
};

const AgeField: React.FC<AgeFieldProps> = ({ inputProps, onChange, value }) => {
  const { t } = useTranslation();
  const [unitIndex, setUnitIndex] = useState(() => getInitialUnitIndex(value));

  const { seconds } = AgeUnits[unitIndex];
  const amount = value ? Math.round(value / seconds) : null;

  const fieldId = inputProps?.id;
  return (
    <div style={{ display: 'flex' }}>
      <Input
        type="number"
        {...inputProps}
        min={0}
        value={amount ?? ''}
        onChange={(evt) => {
          const newAmount = Number.parseInt(evt.target.value, 10);
          onChange(newAmount > 0 ? newAmount * seconds : null);
        }}
      />
      <select
        className="ui select"
        style={{ maxWidth: '100px' }}
        value={AgeUnits[unitIndex].name}
        id={fieldId ? `${fieldId}-unit` : undefined}
        aria-labelledby={fieldId} // tie select to the same label
        onChange={(evt) => {
          const newIndex = evt.target.selectedIndex;
          setUnitIndex(newIndex);
          if (amount) {
            onChange(amount * AgeUnits[newIndex].seconds);
          }
        }}
      >
        {AgeUnits.map(({ name }) => (
          <option key={name} value={name}>
            {translate(name, t, UI.Modules.SEARCH)}
          </option>
        ))}
      </select>
    </div>
  );
};

type TCombTemplate = {
  renderInput: (locals: UI.FormLocals<any, number>) => React.ReactNode;
};

const AgeFieldTemplate: TCombTemplate = {
  renderInput(locals) {
    return (
      <AgeField
        onChange={locals.onChange}
        value={!!locals.value ? Number.parseInt(locals.value as any, 10) : null}
        inputProps={locals.attrs}
      />
    );
  },
};

export default tcomb.form.Form.templates.textbox.clone(AgeFieldTemplate);
