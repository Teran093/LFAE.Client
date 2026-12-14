import { SchemaPath, validate } from '@angular/forms/signals';

/**
 * `required` accepts "   ", but the servers trim text and reject it: catch it in the form instead.
 * Use it next to `required`, with the same message.
 */
export function notBlank(path: SchemaPath<string>, message: string): void {
  validate(path, ({ value }) =>
    value() && !value().trim() ? { kind: 'required', message } : undefined,
  );
}
