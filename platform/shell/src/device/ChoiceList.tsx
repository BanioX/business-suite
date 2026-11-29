import { useId } from 'react';

export interface Choice {
  readonly id: string;
  readonly label: string;
  readonly detail?: string | undefined;
}

interface ChoiceListProps {
  readonly legend: string;
  readonly hint?: string | undefined;
  readonly choices: readonly Choice[];
  readonly value: readonly string[];
  /** One answer (radio) or several (checkboxes). */
  readonly multiple?: boolean | undefined;
  readonly onChange: (value: readonly string[]) => void;
}

/**
 * One question with its answers as large rows (44 px, 16 px text): radio buttons for one
 * answer, check boxes for several. A native group, so the keyboard and the screen reader know it.
 */
export function ChoiceList({
  legend,
  hint,
  choices,
  value,
  multiple = false,
  onChange,
}: ChoiceListProps) {
  const group = useId();
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-xl font-semibold">{legend}</legend>
      {hint === undefined ? null : <p className="text-muted">{hint}</p>}
      <ul className="overflow-hidden rounded-2xl bg-surface shadow-card">
        {choices.map((choice) => {
          const checked = value.includes(choice.id);
          return (
            <li key={choice.id} className="not-first:border-t not-first:border-line">
              <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-3">
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name={group}
                  checked={checked}
                  onChange={() => {
                    onChange(
                      multiple
                        ? checked
                          ? value.filter((id) => id !== choice.id)
                          : [...value, choice.id]
                        : [choice.id],
                    );
                  }}
                  className="mt-1 size-5 shrink-0 accent-accent-edge"
                />
                <span className="min-w-0">
                  <span className="block text-base font-semibold text-fg">{choice.label}</span>
                  {choice.detail === undefined ? null : (
                    <span className="block text-muted">{choice.detail}</span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
