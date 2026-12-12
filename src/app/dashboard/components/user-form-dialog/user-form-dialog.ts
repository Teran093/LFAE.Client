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
import { firstValueFrom, Observable } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import {
  CreateUserRequest,
  DashboardUser,
  UpdateUserRequest,
} from '../../../core/models/dashboard-user';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../../../core/services/user.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { notBlank } from '../../../shared/utils/form-validators';
import { ROLE_OPTIONS } from '../../role-labels';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/** A new user starts as an editor: the most common role, and not one that can't be undone. */
const EMPTY_USER: CreateUserRequest = { email: '', displayName: '', role: 'editor' };

/** Changes to someone's access. They run at once, after a confirmation, not with "Save changes". */
export type AccessAction = 'deactivate' | 'reactivate' | 'revokeSessions' | 'unlinkGoogle';

/** What the confirmation says for each action, and the toast shown once it's done. */
// TODO: i18n
const ACCESS_COPY: Record<
  AccessAction,
  {
    heading: (name: string) => string;
    text: string;
    confirmLabel: string;
    busyLabel: string;
    danger: boolean;
    done: (name: string) => string;
  }
> = {
  deactivate: {
    heading: (name) => `Deactivate ${name}?`,
    text: "They're signed out on every device and can't sign in until an owner reactivates them.",
    confirmLabel: 'Deactivate',
    busyLabel: 'Deactivating…',
    danger: true,
    done: (name) => `${name} was deactivated.`,
  },
  reactivate: {
    heading: (name) => `Reactivate ${name}?`,
    text: 'They can sign in again with their Google account.',
    confirmLabel: 'Reactivate',
    busyLabel: 'Reactivating…',
    danger: false,
    done: (name) => `${name} was reactivated. They can sign in again.`,
  },
  revokeSessions: {
    heading: (name) => `Sign ${name} out everywhere?`,
    text: "They're signed out on every device. They stay active and can sign in again.",
    confirmLabel: 'Sign out everywhere',
    busyLabel: 'Signing out…',
    danger: false,
    done: (name) => `${name} was signed out on every device.`,
  },
  unlinkGoogle: {
    heading: (name) => `Unlink ${name}'s Google account?`,
    text:
      "For someone who replaced their Google account. They're signed out, and their next " +
      'sign-in links the Google account that uses their email address.',
    confirmLabel: 'Unlink Google',
    busyLabel: 'Unlinking…',
    danger: true,
    done: (name) => `${name}'s Google account was unlinked.`,
  },
};

/**
 * Adds or edits a dashboard user, in a native modal <dialog>: the browser keeps focus inside,
 * closes it with Esc and returns focus to the button that opened it. When editing, it also
 * offers the access actions, each with its own confirmation.
 */
@Component({
  imports: [Button, ConfirmDialog, FormField, IconDirective],
  selector: 'app-user-form-dialog',
  templateUrl: './user-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class UserFormDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly userService = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly model = signal<CreateUserRequest>({ ...EMPTY_USER });

  protected readonly roles = ROLE_OPTIONS;
  /** The user being edited, as the API last sent them; null when adding. */
  protected readonly editing = signal<DashboardUser | null>(null);
  /** Editing their own account: owners can't deactivate or sign out themselves here. */
  protected readonly isMe = computed(() => this.editing()?.id === this.auth.user()?.id);
  /** Once linked, Google owns the email address (EMAIL_MANAGED_BY_GOOGLE). */
  protected readonly emailLocked = computed(() => !!this.editing()?.linkedToGoogle);
  /** An owner stays an owner (OWNER_ROLE_IS_PERMANENT). */
  protected readonly roleLocked = computed(() => this.editing()?.role === 'owner');
  /** A failure that belongs to no field (network, server error), shown above the buttons. */
  protected readonly formError = signal<string | null>(null);

  /** The access action waiting for confirmation, its progress and its error. */
  protected readonly pendingAction = signal<AccessAction | null>(null);
  protected readonly actionBusy = signal(false);
  protected readonly actionError = signal<string | null>(null);
  /** The confirmation's texts for the pending action, with the user's name in them. */
  protected readonly actionCopy = computed(() => {
    const action = this.pendingAction();
    const user = this.editing();
    if (!action || !user) {
      return null;
    }
    const copy = ACCESS_COPY[action];
    return { ...copy, heading: copy.heading(user.displayName) };
  });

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
    // Puts the values back and forgets "touched" and "dirty", so no error shows before typing
    this.userForm().reset(
      user
        ? { email: user.email, displayName: user.displayName, role: user.role }
        : { ...EMPTY_USER },
    );
    this.dialog().nativeElement.showModal();
    // A modal dialog focuses its first focusable element (the close button): start on the form
    this.nameInput().nativeElement.focus();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** Opens the confirmation for an access action. */
  protected ask(action: AccessAction): void {
    this.pendingAction.set(action);
    this.actionError.set(null);
    this.confirmDialog().open();
  }

  /** Runs the confirmed access action; on failure the confirmation stays open with the reason. */
  protected async runAction(): Promise<void> {
    const action = this.pendingAction();
    const user = this.editing();
    if (!action || !user) {
      return;
    }

    this.actionBusy.set(true);
    this.actionError.set(null);
    try {
      await firstValueFrom(this.request(action, user.id));
      // The confirmation first, so the browser returns focus to the row's edit button
      this.confirmDialog().close();
      this.close();
      this.notifications.success(ACCESS_COPY[action].done(user.displayName));
    } catch (error) {
      if (error instanceof AppError) {
        // The confirmation shows the error itself: the global handler must not notify again
        error.markAsHandled();
      }
      this.actionError.set(this.actionErrorMessage(error));
    } finally {
      this.actionBusy.set(false);
    }
  }

  /** Adds or saves the user; errors the API finds go next to their field or above the buttons. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    const user = this.editing();
    // submit() touches every field, sends only a valid form and drives submitting()
    await submit(this.userForm, async () => {
      try {
        if (user) {
          const changes = this.changes(user);
          // Nothing changed: no request and no message, just close
          if (Object.keys(changes).length) {
            const saved = await firstValueFrom(this.userService.update(user.id, changes));
            // TODO: i18n
            this.notifications.success(`${saved.displayName}'s changes were saved.`);
          }
        } else {
          const newUser = await firstValueFrom(this.userService.create(this.model()));
          // TODO: i18n
          this.notifications.success(
            `${newUser.displayName} was added. They can sign in with their Google account now.`,
          );
        }
        this.close();
        return undefined;
      } catch (error) {
        return this.saveError(error);
      }
    });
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
            message: 'It comes from their Google account. To change it, unlink Google first.',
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

  /** Why an access action failed, in words for the confirmation. */
  private actionErrorMessage(error: unknown): string {
    // TODO: i18n
    if (error instanceof AppError) {
      switch (error.code) {
        case 'CANNOT_DEACTIVATE_SELF':
          return "You can't deactivate your own account.";
        case 'LAST_ACTIVE_OWNER':
          return 'At least one owner has to stay active. Make another user an owner first.';
      }
    }
    return "That didn't work. Check your connection and try again.";
  }

  /** The API call for each access action. */
  private request(action: AccessAction, id: string): Observable<unknown> {
    switch (action) {
      case 'deactivate':
        return this.userService.update(id, { active: false });
      case 'reactivate':
        return this.userService.update(id, { active: true });
      case 'revokeSessions':
        return this.userService.revokeSessions(id);
      case 'unlinkGoogle':
        return this.userService.unlinkGoogle(id);
    }
  }
}
