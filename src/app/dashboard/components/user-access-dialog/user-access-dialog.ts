import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardUser } from '../../../core/models/dashboard-user';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../../../core/services/user.service';
import { Button } from '../../../shared/components/button/button';
import { AppIconName, IconDirective } from '../../../shared/directives/icon.directive';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/** Changes to someone's access. Each runs at once, after a confirmation. */
export type AccessAction = 'deactivate' | 'reactivate' | 'revokeSessions' | 'unlinkGoogle';

/** How each action appears in the list, what its confirmation says, and its toast once done. */
// TODO: i18n
const ACCESS_COPY: Record<
  AccessAction,
  {
    icon: AppIconName;
    title: string;
    description: string;
    button: string;
    heading: (name: string) => string;
    text: string;
    confirmLabel: string;
    busyLabel: string;
    danger: boolean;
    done: (name: string) => string;
  }
> = {
  revokeSessions: {
    icon: 'tablerLogout',
    title: 'Sign out everywhere',
    description: 'Ends their sessions on every device. They can sign in again right away.',
    button: 'Sign out',
    heading: (name) => `Sign ${name} out everywhere?`,
    text: "They're signed out on every device. They stay active and can sign in again.",
    confirmLabel: 'Sign out everywhere',
    busyLabel: 'Signing out…',
    danger: false,
    done: (name) => `${name} was signed out on every device.`,
  },
  unlinkGoogle: {
    icon: 'tablerUnlink',
    title: 'Unlink Google',
    description:
      'For a new Google account or a new email address. Their next sign-in links the Google ' +
      'account that uses their email.',
    button: 'Unlink',
    heading: (name) => `Unlink ${name}'s Google account?`,
    text:
      "For someone who replaced their Google account. They're signed out, and their next " +
      'sign-in links the Google account that uses their email address.',
    confirmLabel: 'Unlink Google',
    busyLabel: 'Unlinking…',
    danger: true,
    done: (name) => `${name}'s Google account was unlinked.`,
  },
  deactivate: {
    icon: 'tablerUserOff',
    title: 'Deactivate',
    description: "Signs them out, and they can't sign in until an owner reactivates them.",
    button: 'Deactivate',
    heading: (name) => `Deactivate ${name}?`,
    text: "They're signed out on every device and can't sign in until an owner reactivates them.",
    confirmLabel: 'Deactivate',
    busyLabel: 'Deactivating…',
    danger: true,
    done: (name) => `${name} was deactivated.`,
  },
  reactivate: {
    icon: 'tablerUserCheck',
    title: 'Reactivate',
    description: 'Lets them sign in again with their Google account.',
    button: 'Reactivate',
    heading: (name) => `Reactivate ${name}?`,
    text: 'They can sign in again with their Google account.',
    confirmLabel: 'Reactivate',
    busyLabel: 'Reactivating…',
    danger: false,
    done: (name) => `${name} was reactivated. They can sign in again.`,
  },
};

/**
 * Shows whether a user can sign in and offers the access actions (sign out everywhere, unlink
 * Google, deactivate or reactivate), each behind a confirmation. Apart from the edit dialog,
 * because these run at once instead of with "Save changes".
 */
@Component({
  imports: [Button, ConfirmDialog, IconDirective],
  selector: 'app-user-access-dialog',
  templateUrl: './user-access-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class UserAccessDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly userService = inject(UserService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly copy = ACCESS_COPY;
  protected readonly user = signal<DashboardUser | null>(null);
  /** Their own account: owners can't take their own access away (CANNOT_DEACTIVATE_SELF). */
  protected readonly isMe = computed(() => this.user()?.id === this.auth.user()?.id);

  /** The actions that apply to the user now, the one that takes access away last. */
  protected readonly actions = computed<AccessAction[]>(() => {
    const user = this.user();
    if (!user) {
      return [];
    }

    const actions: AccessAction[] = [];
    // Only someone active has sessions to end
    if (user.active) {
      actions.push('revokeSessions');
    }
    if (user.linkedToGoogle) {
      actions.push('unlinkGoogle');
    }
    if (user.active) {
      actions.push('deactivate');
    } else {
      actions.push('reactivate');
    }
    return actions;
  });

  /** The action waiting for confirmation, its progress and its error. */
  protected readonly pendingAction = signal<AccessAction | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** The confirmation's texts for the pending action, with the user's name in them. */
  protected readonly confirmCopy = computed(() => {
    const action = this.pendingAction();
    const user = this.user();
    if (!action || !user) {
      return null;
    }
    const copy = ACCESS_COPY[action];
    return {
      heading: copy.heading(user.displayName),
      text: copy.text,
      confirmLabel: copy.confirmLabel,
      busyLabel: copy.busyLabel,
      danger: copy.danger,
    };
  });

  /** Only called from a click, so it never runs on the server. */
  public open(user: DashboardUser): void {
    this.user.set(user);
    this.dialog().nativeElement.showModal();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  protected ask(action: AccessAction): void {
    this.pendingAction.set(action);
    this.error.set(null);
    this.confirmDialog().open();
  }

  /** Runs the confirmed action; on failure the confirmation stays open with the reason. */
  protected async run(): Promise<void> {
    const action = this.pendingAction();
    const user = this.user();
    if (!action || !user) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.request(action, user.id));
      // The confirmation first, so the browser returns focus to the row's access button
      this.confirmDialog().close();
      this.close();
      this.notifications.success(ACCESS_COPY[action].done(user.displayName));
    } catch (error) {
      if (error instanceof AppError) {
        // The confirmation shows the error itself: the global handler must not notify again
        error.markAsHandled();
      }
      this.error.set(this.errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Why an action failed, in words for the confirmation. */
  private errorMessage(error: unknown): string {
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
