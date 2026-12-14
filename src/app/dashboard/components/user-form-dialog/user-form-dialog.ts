import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import {
  disabled,
  email,
  form,
  FormField,
  maxLength,
  required,
  submit,
  TreeValidationResult,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import {
  CreateUserRequest,
  DashboardUser,
  UpdateUserRequest,
} from '../../../core/models/dashboard-user';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../../../core/services/user.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { notBlank } from '../../../shared/utils/form-validators';
import { ROLE_OPTIONS } from '../../role-labels';

/**
 * The form's values for a new user. A new object on every call, so the form never changes a
 * shared one. Starts as an editor: the most common role, and not one that can't be undone.
 */
function emptyUser(): CreateUserRequest {
  return { email: '', displayName: '', role: 'editor' };
}

/**
 * Adds or edits a dashboard user, in a native modal <dialog>: the browser keeps focus inside,
 * closes it with Esc and returns focus to the button that opened it. Access (sign out,
 * deactivate…) has its own dialog, UserAccessDialog.
 */
@Component({
  imports: [Button, FormField, IconDirective],
  selector: 'app-user-form-dialog',
  templateUrl: './user-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class UserFormDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  private readonly userService = inject(UserService);
  private readonly notifications = inject(NotificationService);
  private readonly model = signal<CreateUserRequest>(emptyUser());

  protected readonly roles = ROLE_OPTIONS;
  /** The user being edited, as the API last sent them; null when adding. */
  protected readonly editing = signal<DashboardUser | null>(null);
  /** Once linked, Google owns the email address (EMAIL_MANAGED_BY_GOOGLE). */
  protected readonly emailLocked = computed(() => this.editing()?.linkedToGoogle === true);
  /** An owner stays an owner (OWNER_ROLE_IS_PERMANENT). */
  protected readonly roleLocked = computed(() => this.editing()?.role === 'owner');
  /** A failure that belongs to no field (network, server error), shown above the buttons. */
  protected readonly formError = signal<string | null>(null);

  // TODO: i18n (messages). Limits as in LFAE.Api's CreateUserRequest. notBlank uses required's
  // message, so a name of only spaces reads as empty
  protected readonly userForm = form(this.model, (path) => {
    // Display name
    required(path.displayName, { message: 'Enter their name.' });
    notBlank(path.displayName, 'Enter their name.');
    maxLength(path.displayName, 100, { message: 'Use 100 characters or fewer.' });
    // Email
    required(path.email, { message: 'Enter their email address.' });
    email(path.email, { message: 'Enter an email address like name@example.com.' });
    maxLength(path.email, 254, { message: 'Use 254 characters or fewer.' });
    disabled(path.email, { when: this.emailLocked });

    // Role
    disabled(path.role, { when: this.roleLocked });
  });

  /**
   * Opens empty to add a user, or with `user`'s values to edit them.
   * Only called from a click, so it never runs on the server.
   */
  public open(user?: DashboardUser): void {
    this.editing.set(user ?? null);
    this.formError.set(null);
    let values = emptyUser();
    if (user) {
      values = { email: user.email, displayName: user.displayName, role: user.role };
    }
    // Puts the values back and forgets "touched" and "dirty", so no error shows before typing
    this.userForm().reset(values);
    this.dialog().nativeElement.showModal();
    // A modal dialog focuses its first focusable element (the close button): start on the form
    this.nameInput().nativeElement.focus();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** Adds or saves the user; errors the API finds go next to their field or above the buttons. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    const user = this.editing();
    // submit() marks every field as touched, runs the function only if the form is valid, and
    // turns on submitting() meanwhile. What the function returns is shown as field errors.
    await submit(this.userForm, async () => {
      try {
        if (user) {
          await this.saveChanges(user);
        } else {
          await this.addUser();
        }
        return undefined;
      } catch (error) {
        return this.saveError(error);
      }
    });
  }

  /** Sends the new user; once the API accepts them, says so and closes. */
  private async addUser(): Promise<void> {
    const newUser = await firstValueFrom(this.userService.create(this.model()));
    // TODO: i18n
    this.notifications.success(
      `${newUser.displayName} was added. They can sign in with their Google account now.`,
    );
    this.close();
  }

  /** Sends only what changed; once the API accepts it, says so and closes. */
  private async saveChanges(user: DashboardUser): Promise<void> {
    const changes = this.changes(user);
    const nothingChanged = Object.keys(changes).length === 0;
    if (nothingChanged) {
      // No request and no message: just close
      this.close();
      return;
    }
    const saved = await firstValueFrom(this.userService.update(user.id, changes));
    // TODO: i18n
    this.notifications.success(`${saved.displayName}'s changes were saved.`);
    this.close();
  }

  /** Only the fields that differ from `user`, compared the way the API normalizes them. */
  private changes(user: DashboardUser): UpdateUserRequest {
    const { displayName, email, role } = this.model();
    const changes: UpdateUserRequest = {};
    if (displayName.trim() !== user.displayName) {
      changes.displayName = displayName.trim();
    }
    // The API stores emails trimmed and in lowercase: "Ana@x.com" is the same address
    if (email.trim().toLowerCase() !== user.email) {
      changes.email = email;
    }
    if (role !== user.role) {
      changes.role = role;
    }
    return changes;
  }

  /** Puts a failed save on the email field when it's about the email, otherwise above the buttons. */
  private saveError(error: unknown): TreeValidationResult {
    if (error instanceof AppError) {
      // The form shows the error itself: the global handler must not notify again
      error.markAsHandled();
      // TODO: i18n
      switch (error.code) {
        case 'USER_EMAIL_TAKEN':
          return {
            fieldTree: this.userForm.email,
            kind: 'server',
            message: 'Another user already has this email address.',
          };
        case 'EMAIL_MANAGED_BY_GOOGLE':
          return {
            fieldTree: this.userForm.email,
            kind: 'server',
            message:
              'It comes from their Google account. To change it, unlink Google in their access first.',
          };
        case 'OWNER_ROLE_IS_PERMANENT':
          this.formError.set("The owner role can't be taken away.");
          return undefined;
      }
    }
    // TODO: i18n
    this.formError.set(
      this.editing()
        ? "The changes couldn't be saved. Check your connection and try again."
        : "The user couldn't be added. Check your connection and try again.",
    );
    return undefined;
  }
}
