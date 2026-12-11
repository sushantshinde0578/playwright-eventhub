import { test } from '@playwright/test';

type AsyncMethod<This, Args extends unknown[], Return> = (
  this: This,
  ...args: Args
) => Promise<Return>;

/**
 * Method decorator that wraps a page-object / component action in `test.step`,
 * so HTML reports and traces read as business steps ("LoginPage › Sign in as {0}")
 * instead of raw clicks. `box: true` points failures at the calling test line.
 *
 * Placeholders `{0}`, `{1}` … are replaced with the matching argument, and
 * `{0.email}` reads a property of an object argument.
 */
export function step(title?: string) {
  return function <This extends object, Args extends unknown[], Return>(
    target: AsyncMethod<This, Args, Return>,
    context: ClassMethodDecoratorContext<This, AsyncMethod<This, Args, Return>>,
  ): AsyncMethod<This, Args, Return> {
    return function (this: This, ...args: Args): Promise<Return> {
      const owner = this.constructor.name;
      const name = `${owner} › ${title ? interpolate(title, args) : String(context.name)}`;
      return test.step(name, () => target.call(this, ...args), { box: true });
    };
  };
}

/** Wrap an ad-hoc block in a named, boxed report step. */
export function runStep<T>(title: string, body: () => Promise<T>): Promise<T> {
  return test.step(title, body, { box: true });
}

function interpolate(template: string, args: readonly unknown[]): string {
  return template.replace(/\{(\d+)(?:\.(\w+))?\}/g, (_match, index: string, prop?: string) => {
    let value: unknown = args[Number(index)];
    if (prop && value !== null && typeof value === 'object') {
      value = (value as Record<string, unknown>)[prop];
    }
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '…';
  });
}
