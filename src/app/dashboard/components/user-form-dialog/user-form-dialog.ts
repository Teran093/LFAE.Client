import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { email, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CreateUserRequest, DashboardUser } from '../../../core/models/dashboard-user';
import { UserService } from '../../../core/services/user.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { notBlank } from '../../../shared/utils/form-validators';
import { ROLE_OPTIONS } from '../../role-labels';

/** A new user starts as an editor: the most common role, and not one that can't be undone. */
const EMPTY_USER: CreateUserRequest = { email: '', displayName: '', role: 'editor' };

/**
 * Form to add a dashboard user, in a native modal <dialog>: the browser keeps focus inside,
 * closes it with Esc and returns focus to the button that opened it.
 */
@Component({
  imports: [Button, FormField, IconDirective],
  selector: 'app-user-form-dialog',
  templateUrl: './user-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class UserFormDialog {
  /** Emitted with the new user once the API has saved them; the dialog has closed by then. */
  public readonly saved = output<DashboardUser>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  private readonly userService = inject(UserService);
  private readonly model = signal<CreateUserRequest>({ ...EMPTY_USER });

  protected readonly roles = ROLE_OPTIONS;
  /** A failure that belongs to no field (network, server error), shown above the buttons. */
  protected readonly formError = signal<string | null>(null);

  // TODO: i18n (messages). Limits as in LFAE.Api's CreateUserRequest. notBlank uses required's
  // message, so a name of only spaces reads as empty
  protected readonly userForm = form(this.model, (path) => {
    required(path.displayName, { message: 'Enter their name.' });
    notBlank(path.displayName, 'Enter their name.');
    maxLength(path.displayName, 100, { message: 'Use 100 characters or fewer.' });

    required(path.email, { message: 'Enter their email address.' });
    email(path.email, { message: 'Enter an email address like name@example.com.' });
    maxLength(path.email, 254, { message: 'Use 254 characters or fewer.' });
  });

  /** Opens with an empty form. Only called from a click, so it never runs on the server. */
  public open(): void {
    this.formError.set(null);
    // Puts the values back and forgets "touched", so no error shows before typing
    this.userForm().reset({ ...EMPTY_USER });
    this.dialog().nativeElement.showModal();
    // A modal dialog focuses its first focusable element (the close button): start on the form
    this.nameInput().nativeElement.focus();
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** Sends the form; errors the API finds go next to their field or above the buttons. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    await submit(this.userForm, async () => {
      try {
        const newUser = await firstValueFrom(this.userService.create(this.model()));
        this.saved.emit(newUser);
        this.close();
        return undefined;
      } catch (error) {
        if (error instanceof AppError) {
          // The form shows the error itself: the global handler must not notify again
          error.markAsHandled();
          if (error.code === 'USER_EMAIL_TAKEN') {
            // TODO: i18n
            return {
              fieldTree: this.userForm.email,
              kind: 'server',
              message: 'Another user already has this email address.',
            };
          }
        }
        // TODO: i18n
        this.formError.set("The user couldn't be added. Check your connection and try again.");
        return undefined;
      }
    });
  }
}
