import type { ReactNode } from 'react';
import { INDIAN_STATES, type Address } from '../types';

interface BaseProps {
  label: string;
  required?: boolean;
  readOnly?: boolean;
  wide?: boolean;
  hint?: string;
}

function Wrap({ label, required, wide, hint, children }: BaseProps & { children: ReactNode }) {
  return (
    <label className={`field${wide ? ' wide' : ''}`}>
      <span className="field-label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      {children}
      {hint && <small className="hint">{hint}</small>}
    </label>
  );
}

export function TextField(
  props: BaseProps & {
    value: string;
    onChange: (v: string) => void;
    type?: string;
    inputMode?: 'text' | 'numeric' | 'tel' | 'email';
    maxLength?: number;
    placeholder?: string;
    suggestions?: readonly string[];
  },
) {
  const { value, onChange, type = 'text', readOnly, inputMode, maxLength, placeholder, suggestions } = props;
  const listId = suggestions ? `dl-${props.label.replace(/\W/g, '')}` : undefined;
  return (
    <Wrap {...props}>
      {suggestions && (
        <datalist id={listId}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
      <input
        list={listId}
        type={type}
        value={value}
        readOnly={readOnly}
        disabled={readOnly}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Wrap>
  );
}

export function TextArea(props: BaseProps & { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const { value, onChange, readOnly, rows = 3, placeholder } = props;
  return (
    <Wrap {...props}>
      <textarea value={value} rows={rows} placeholder={placeholder} readOnly={readOnly} disabled={readOnly} onChange={(e) => onChange(e.target.value)} />
    </Wrap>
  );
}

export function SelectField<T extends string>(
  props: BaseProps & { value: T; onChange: (v: T) => void; options: readonly T[] },
) {
  const { value, onChange, readOnly, options } = props;
  return (
    <Wrap {...props}>
      <select value={value} disabled={readOnly} onChange={(e) => onChange(e.target.value as T)}>
        <option value="">-- Select --</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </Wrap>
  );
}

export function RadioGroup<T extends string>(
  props: BaseProps & { value: T; onChange: (v: T) => void; options: readonly T[]; name: string },
) {
  const { value, onChange, readOnly, options, name } = props;
  return (
    <Wrap {...props}>
      <div className="radio-row">
        {options.map((o) => (
          <label key={o} className="radio">
            <input type="radio" name={name} checked={value === o} disabled={readOnly} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </Wrap>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="section">
      <legend>{title}</legend>
      <div className="grid">{children}</div>
    </fieldset>
  );
}

/** Address line 1/2, city, state/UT dropdown and pincode. */
export function AddressFields({ title, value, onChange, required, readOnly, hint }: {
  title: string;
  value: Address;
  onChange: (a: Address) => void;
  required?: boolean;
  readOnly?: boolean;
  hint?: string;
}) {
  const set = (k: keyof Address) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <>
      <div className="wide subhead">
        {title}
        {hint && <small className="hint"> — {hint}</small>}
      </div>
      <TextField label="Address line 1 (flat no., building)" wide required={required} value={value.line1} onChange={set('line1')} readOnly={readOnly} />
      <TextField label="Address line 2 (street)" wide value={value.line2} onChange={set('line2')} readOnly={readOnly} />
      <TextField label="City" required={required} value={value.city} onChange={set('city')} readOnly={readOnly} />
      <SelectField label="State / UT" required={required} value={value.state} options={INDIAN_STATES as readonly string[]} onChange={set('state')} readOnly={readOnly} />
      <TextField label="Pincode" required={required} inputMode="numeric" maxLength={6} value={value.pincode} onChange={(v) => set('pincode')(v.replace(/\D/g, ''))} readOnly={readOnly} />
    </>
  );
}
