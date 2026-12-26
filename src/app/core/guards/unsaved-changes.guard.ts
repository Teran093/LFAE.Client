import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { UnsavedChangesService } from '../services/unsaved-changes.service';

/** For the routes of pages with a form: asks before leaving one with unsaved changes. */
export const unsavedChangesGuard: CanDeactivateFn<unknown> = () =>
  inject(UnsavedChangesService).canLeave();
