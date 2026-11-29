// Origin: BanioX/Randen apps/web/src/features/settings/PasswordField.tsx @ e0f0907 — adapted: kit from @onestrand/ui
import { Field, controlClass } from '@onestrand/ui';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string | undefined;
  error?: string | null | undefined;
  autoComplete?: 'new-password' | 'current-password';
  disabled?: boolean | undefined;
  /** `numeric` shows the number pad (a PIN). */
  inputMode?: 'numeric' | undefined;
}

/** A password in a field that hides it; the kit has no such field, so it is built from `Field`. */
export function PasswordField({
  label,
  value,
  onChange,
  hint,
  error,
  autoComplete = 'new-password',
  disabled = false,
  inputMode,
}: PasswordFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <input
          {...control}
          type="password"
          value={value}
          autoComplete={autoComplete}
          inputMode={inputMode}
          disabled={disabled}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className={controlClass(error !== undefined && error !== null && error !== '')}
        />
      )}
    </Field>
  );
}
