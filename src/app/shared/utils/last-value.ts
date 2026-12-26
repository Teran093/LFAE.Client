import { linkedSignal, Resource, Signal } from '@angular/core';

/**
 * A resource's value once it has loaded, kept when a later reload fails (the resource itself drops
 * it). Use it for the lists of a form: losing them would close the form and what is typed in it.
 */
export function lastValue<T>(resource: Resource<T>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => {
      // The first load doesn't count: a resource with a default value already has it by then
      const hasLoaded = resource.status() !== 'loading' && resource.hasValue();
      return hasLoaded ? resource.value() : undefined;
    },
    computation: (value, previous) => value ?? previous?.value,
  }).asReadonly();
}
