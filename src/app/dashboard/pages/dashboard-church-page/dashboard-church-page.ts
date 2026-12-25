import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { ChurchPhotoSet, DashboardChurch } from '../../../core/models/dashboard-church';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { LanguageService } from '../../../core/services/language.service';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { lastValue } from '../../../shared/utils/last-value';
import { canEditChurches } from '../../../shared/utils/roles';
import { ChurchDetails } from '../../components/church-details/church-details';
import { ChurchForm } from '../../components/church-form/church-form';
import { ChurchPhotos } from '../../components/church-photos/church-photos';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';

/** One church: a form for owners and editors, only its details for contributors. */
@Component({
  imports: [
    Button,
    ChurchDetails,
    ChurchForm,
    ChurchPhotos,
    ConfirmDialog,
    EmptyState,
    IconDirective,
    RouterLink,
  ],
  selector: 'app-dashboard-church-page',
  templateUrl: './dashboard-church-page.html',
})
export class DashboardChurchPage {
  private readonly confirmDialog = viewChild(ConfirmDialog);
  private readonly form = viewChild(ChurchForm);
  private readonly photos = viewChild(ChurchPhotos);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly churchService = inject(DashboardChurchService);
  private readonly notifications = inject(NotificationService);
  private readonly languageList = inject(LanguageService).languages;
  private readonly countryList = inject(CountryService).countries;
  private readonly meetingTypeList = inject(MeetingTypeService).meetingTypes;

  /** The form's lists: undefined until they load, and kept if a later reload fails. */
  protected readonly languages = lastValue(this.languageList);
  protected readonly countries = lastValue(this.countryList);
  protected readonly meetingTypes = lastValue(this.meetingTypeList);

  /** Undefined on /churches/new. */
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? undefined;
  protected readonly isNew = this.id === undefined;
  protected readonly detail = this.churchService.detailResource(() => this.id);
  /** Kept if a later reload fails, as the lists above: losing it would close the form. */
  private readonly loadedChurch = lastValue(this.detail);
  /** The church, or null for a new one and until it loads. */
  protected readonly church = computed(() => this.loadedChurch() ?? null);
  protected readonly canEdit = computed(() => canEditChurches(this.auth.user()?.role));

  protected readonly isGone = computed(() => {
    const error = this.detail.error();
    return error instanceof AppError && error.code === 'RESOURCE_NOT_FOUND';
  });

  private readonly resources = [
    this.languageList,
    this.countryList,
    this.meetingTypeList,
    this.detail,
  ];
  protected readonly hasFailed = computed(() =>
    this.resources.some((resource) => resource.error()),
  );

  protected readonly heading = computed(() => {
    const church = this.church();
    if (church) {
      return this.nameOf(church);
    }
    return this.isNew ? 'New church' : 'Church'; // TODO: i18n
  });

  /** Saved or in the trash: there is nothing left to lose. */
  private isFinished = false;

  /** The move to the trash: its progress and its error. */
  protected readonly isMoving = signal(false);
  protected readonly moveError = signal<string | null>(null);

  constructor() {
    // canEdit: once the session ends the form is gone, and nothing can be saved
    inject(UnsavedChangesService).watch(
      () =>
        !this.isFinished &&
        this.canEdit() &&
        ((this.form()?.hasChanges() ?? false) || (this.photos()?.hasChanges() ?? false)),
    );
    // Another page or person may have changed them. It does nothing while they are still loading
    this.countryList.reload();
    this.meetingTypeList.reload();
  }

  /** Loads again only what failed. */
  protected retry(): void {
    for (const resource of this.resources) {
      if (resource.error()) {
        resource.reload();
      }
    }
  }

  protected onSaved(church: DashboardChurch): void {
    this.isFinished = true;
    // TODO: i18n
    this.notifications.success(`${this.nameOf(church)} was ${this.isNew ? 'added' : 'saved'}.`);
    // replaceUrl: the browser's "back" doesn't return to a form that is already finished
    void this.router.navigate(['/dashboard/churches'], { replaceUrl: true });
  }

  /** Photos are saved on their own: keep them with the church, without touching the form. */
  protected onPhotosChanged(photos: ChurchPhotoSet): void {
    const church = this.church();
    if (church) {
      this.detail.set({ ...church, ...photos });
    }
  }

  protected askToMove(): void {
    this.moveError.set(null);
    this.confirmDialog()?.open();
  }

  /** On failure the confirmation stays open with the reason. */
  protected async moveToTrash(): Promise<void> {
    const church = this.church();
    if (!church) {
      return;
    }
    this.isMoving.set(true);
    this.moveError.set(null);
    try {
      await firstValueFrom(this.churchService.moveToTrash(church.id), { defaultValue: undefined });
      this.isFinished = true;
      this.confirmDialog()?.close();
      this.notifications.success(`${this.nameOf(church)} was moved to the trash.`); // TODO: i18n
      void this.router.navigate(['/dashboard/churches']);
    } catch (error) {
      if (error instanceof AppError) {
        // The confirmation shows the error itself: the global handler must not notify again
        error.markAsHandled();
      }
      // TODO: i18n
      const isGone = error instanceof AppError && error.code === 'RESOURCE_NOT_FOUND';
      this.moveError.set(
        isGone
          ? 'Someone has already moved this church to the trash.'
          : "That didn't work. Check your connection and try again.",
      );
    } finally {
      this.isMoving.set(false);
    }
  }

  /** Its name in the default language, which comes first and is required. */
  private nameOf(church: DashboardChurch): string {
    return church.translations[0]?.name ?? church.city;
  }
}
