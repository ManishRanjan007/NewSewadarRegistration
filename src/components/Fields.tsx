import type { ReactNode } from 'react';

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

export function TextArea(props: BaseProps & { value: string; onChange: (v: string) => void; rows?: number }) {
  const { value, onChange, readOnly, rows = 3 } = props;
  return (
    <Wrap {...props}>
      <textarea value={value} rows={rows} readOnly={readOnly} disabled={readOnly} onChange={(e) => onChange(e.target.value)} />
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
