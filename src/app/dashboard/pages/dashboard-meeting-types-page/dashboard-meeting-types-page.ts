import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { MeetingTypeSummary } from '../../../core/models/meeting-type';
import { AuthService } from '../../../core/services/auth.service';
import { LanguageService } from '../../../core/services/language.service';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { canEditChurches } from '../../../shared/utils/roles';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { MeetingTypeChurchesDialog } from '../../components/meeting-type-churches-dialog/meeting-type-churches-dialog';
import { MeetingTypeFormDialog } from '../../components/meeting-type-form-dialog/meeting-type-form-dialog';

/**
 * The meeting types churches choose from. Everyone reads them, owners and editors add them, and
 * only owners change or delete them.
 */
@Component({
  imports: [
    Button,
    ConfirmDialog,
    EmptyState,
    IconDirective,
    MeetingTypeChurchesDialog,
    MeetingTypeFormDialog,
  ],
  selector: 'app-dashboard-meeting-types-page',
  templateUrl: './dashboard-meeting-types-page.html',
})
export class DashboardMeetingTypesPage {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly churchesDialog = viewChild.required(MeetingTypeChurchesDialog);
  private readonly meetingTypeService = inject(MeetingTypeService);
  private readonly languageList = inject(LanguageService).languages;
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly types = this.meetingTypeService.meetingTypes;
  /** The types, or none while loading or after an error (value() throws in that state). */
  protected readonly list = computed(() => (this.types.hasValue() ? this.types.value() : []));
  protected readonly languages = computed(() =>
    this.languageList.hasValue() ? this.languageList.value() : [],
  );

  /** The form asks for a name per language, so it needs them loaded. */
  private readonly hasLanguages = computed(() => this.languages().some((l) => l.isDefault));
  /** These only decide what to show: the API checks the role on every request. */
  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');
  protected readonly canAdd = computed(
    () => this.hasLanguages() && canEditChurches(this.auth.user()?.role),
  );
  protected readonly canRename = computed(() => this.hasLanguages() && this.isOwner());

  /** The type waiting for confirmation, the delete's progress and its error. */
  protected readonly typeToDelete = signal<MeetingTypeSummary | null>(null);
  protected readonly isDeleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  constructor() {
    // Churches saved elsewhere change the counts. It does nothing while still loading
    this.types.reload();
    reloadOnReturn(this.types, this.languageList);
  }

  /** Asks for confirmation, or for a replacement when churches use it. */
  protected askToDelete(type: MeetingTypeSummary): void {
    if (type.churchCount > 0) {
      this.churchesDialog().open(type, true);
      return;
    }
    this.typeToDelete.set(type);
    this.deleteError.set(null);
    this.confirmDialog().open();
  }

  protected async delete(): Promise<void> {
    const type = this.typeToDelete();
    if (!type) {
      return;
    }
    this.isDeleting.set(true);
    this.deleteError.set(null);
    try {
      await firstValueFrom(this.meetingTypeService.delete(type.id), { defaultValue: undefined });
      this.confirmDialog().close();
      this.focusTitle();
      this.notifications.success(`${type.name} was deleted.`); // TODO: i18n
    } catch (error) {
      this.onDeleteError(error, type);
    } finally {
      this.isDeleting.set(false);
    }
  }

  /** The row and its button disappear, so the keyboard focus needs another place. */
  protected focusTitle(): void {
    this.title().nativeElement.focus();
  }

  private onDeleteError(error: unknown, type: MeetingTypeSummary): void {
    const code = error instanceof AppError ? error.code : null;
    if (error instanceof AppError) {
      // The page shows the error itself: the global handler must not notify again
      error.markAsHandled();
    }
    // The list was out of date if someone used the type or deleted it meanwhile
    this.types.reload();
    if (code === 'MEETING_TYPE_IN_USE') {
      this.confirmDialog().close();
      this.churchesDialog().open(type, true);
      return;
    }
    // TODO: i18n
    this.deleteError.set(
      code === 'RESOURCE_NOT_FOUND'
        ? 'Someone has already deleted this meeting type.'
        : "That didn't work. Check your connection and try again.",
    );
  }
}
