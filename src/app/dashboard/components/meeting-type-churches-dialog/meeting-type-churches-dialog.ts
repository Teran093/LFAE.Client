import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { MeetingTypeSummary } from '../../../core/models/meeting-type';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';

/**
 * Lists the churches that use a meeting type. To delete that type, it also asks which one their
 * meetings change to: the API doesn't delete a type in use.
 */
@Component({
  imports: [Button, FormField, IconDirective],
  selector: 'app-meeting-type-churches-dialog',
  templateUrl: './meeting-type-churches-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class MeetingTypeChurchesDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly meetingTypeService = inject(MeetingTypeService);
  private readonly notifications = inject(NotificationService);

  /** Every type, to choose the replacement from. */
  public readonly types = input.required<MeetingTypeSummary[]>();
  /** The type was replaced and deleted. */
  public readonly replaced = output<void>();

  /** The type being shown; null until the dialog opens for the first time. */
  protected readonly type = signal<MeetingTypeSummary | null>(null);
  protected readonly isReplacing = signal(false);
  /** Its churches: choosing a type in `open` is what sends the request. */
  protected readonly detail = this.meetingTypeService.detailResource(() => this.type()?.id);

  /** The churches, or none while loading or after an error (detail.value() throws in that state). */
  protected readonly churches = computed(() =>
    this.detail.hasValue() ? this.detail.value().usedBy : [],
  );
  protected readonly otherTypes = computed(() =>
    this.types().filter(({ id }) => id !== this.type()?.id),
  );

  /** A failure to replace the type, shown above the buttons. */
  protected readonly replaceError = signal<string | null>(null);
  private readonly model = signal({ replacementId: '' });
  protected readonly replaceForm = form(this.model, (path) => {
    required(path.replacementId, { message: 'Choose a meeting type.' }); // TODO: i18n
  });

  /** `isReplacing`: to delete the type. Only called from a click, so it never runs on the server. */
  public open(type: MeetingTypeSummary, isReplacing = false): void {
    const isSameType = this.type()?.id === type.id;
    this.type.set(type);
    this.isReplacing.set(isReplacing);
    this.replaceError.set(null);
    this.replaceForm().reset({ replacementId: '' });
    if (isSameType) {
      // Same id, so the resource sees no change; its churches may have changed since
      this.detail.reload();
    }
    this.dialog().nativeElement.showModal();
  }

  /** Not while replacing: its result would arrive with the dialog gone. */
  protected close(): void {
    if (!this.replaceForm().submitting()) {
      this.dialog().nativeElement.close();
    }
  }

  protected onCancel(event: Event): void {
    if (this.replaceForm().submitting()) {
      event.preventDefault();
    }
  }

  protected async replace(event: Event): Promise<void> {
    event.preventDefault();
    this.replaceError.set(null);
    await submit(this.replaceForm, async () => {
      try {
        await this.send();
      } catch (error) {
        this.replaceError.set(this.errorMessage(error));
      }
    });
    this.replaceForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  private async send(): Promise<void> {
    const type = this.type()!;
    const { replacementId } = this.model();
    const replacement = this.otherTypes().find(({ id }) => id === replacementId);
    await firstValueFrom(this.meetingTypeService.replace(type.id, replacementId), {
      defaultValue: undefined,
    });
    this.dialog().nativeElement.close();
    // TODO: i18n
    this.notifications.success(`${type.name} was replaced with ${replacement?.name} and deleted.`);
    this.replaced.emit();
  }

  private errorMessage(error: unknown): string {
    // TODO: i18n
    if (error instanceof AppError) {
      // The dialog shows the error itself: the global handler must not notify again
      error.markAsHandled();
      switch (error.code) {
        case 'UNKNOWN_MEETING_TYPE':
          this.meetingTypeService.meetingTypes.reload();
          this.replaceForm().reset({ replacementId: '' });
          return 'The type you chose no longer exists. Choose another one.';
        case 'RESOURCE_NOT_FOUND':
          this.meetingTypeService.meetingTypes.reload();
          return 'Someone has already deleted this meeting type.';
      }
    }
    return "That didn't work. Check your connection and try again.";
  }
}
