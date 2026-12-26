import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AppError } from '../../../core/errors/app-error';
import { DashboardChurch } from '../../../core/models/dashboard-church';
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
import { EditHeader } from '../../components/edit-header/edit-header';
import { MoveToTrashDialog } from '../../components/move-to-trash-dialog/move-to-trash-dialog';

/** One church: a form for owners and editors, only its details for contributors. */
@Component({
  imports: [
    Button,
    ChurchDetails,
    ChurchForm,
    ChurchPhotos,
    EditHeader,
    EmptyState,
    IconDirective,
    MoveToTrashDialog,
  ],
  selector: 'app-dashboard-church-page',
  templateUrl: './dashboard-church-page.html',
  host: { class: 'block' },
})
export class DashboardChurchPage {
  private readonly trashDialog = viewChild(MoveToTrashDialog);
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
  protected readonly loadedChurch = lastValue(this.detail);
  /** The church once saved, while its photos are still to be saved. */
  private readonly savedChurch = signal<DashboardChurch | null>(null);
  /** The church, or null for a new one and until it loads. */
  protected readonly church = computed(() => this.savedChurch() ?? this.loadedChurch() ?? null);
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

  /** Whether the form is on the page: there is something to save. */
  protected readonly hasForm = computed(() => this.form() !== undefined);

  protected readonly heading = computed(() => {
    const church = this.church();
    if (church) {
      return this.nameOf(church);
    }
    return this.isNew ? 'New church' : 'Church'; // TODO: i18n
  });

  /** Saved or in the trash: there is nothing left to lose. */
  private isFinished = false;
  private isDestroyed = false;

  protected readonly isSavingPhotos = signal(false);
  /** The message on screen about the last try to save, to take it away when it's out of date. */
  private noticeId: number | null = null;
  /** isLoading: the photos are loaded again when someone else changed them. */
  protected readonly isBusy = computed(
    () => (this.form()?.isSaving() ?? false) || this.isSavingPhotos() || this.detail.isLoading(),
  );
  /** The form gets it uncalled, and calls it when saving: at first the photos aren't ready. */
  protected readonly arePhotosChanged = computed(() => this.photos()?.isChanged() ?? false);
  // TODO: i18n
  protected readonly saveStatus = computed(() => {
    const isChanged = this.form()?.hasChanges() || this.arePhotosChanged();
    return this.photos()?.progress() ?? (isChanged ? 'Unsaved changes' : '');
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      this.dismissNotice();
    });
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

  /** The church is saved; now its photos. If one fails, the page stays open to try again. */
  protected async onSaved(church: DashboardChurch): Promise<void> {
    // From here on, saving again changes this church: a new one must not be added twice
    this.savedChurch.set(church);
    this.isSavingPhotos.set(true);
    const problem = await this.photos()!.save(church.id);
    this.isSavingPhotos.set(false);
    if (this.isDestroyed) {
      return;
    }
    if (problem) {
      // TODO: i18n
      this.showError(`The church was saved, but not all its photos. ${problem}`);
      return;
    }
    this.isFinished = true;
    // TODO: i18n
    this.notifications.success(`${this.nameOf(church)} was ${this.isNew ? 'added' : 'saved'}.`);
    // replaceUrl: the browser's "back" doesn't return to a form that is already finished
    void this.router.navigate(['/dashboard/churches'], { replaceUrl: true });
  }

  protected showError(message: string): void {
    this.dismissNotice();
    this.noticeId = this.notifications.showError(message);
  }

  protected showUnchanged(): void {
    this.dismissNotice();
    // TODO: i18n
    this.noticeId = this.notifications.info('There are no changes to save.');
  }

  /** Before saving again: the last message no longer says how it went. */
  protected dismissNotice(): void {
    if (this.noticeId !== null) {
      this.notifications.dismiss(this.noticeId);
      this.noticeId = null;
    }
  }

  protected askToMove(church: DashboardChurch): void {
    this.trashDialog()?.open({ id: church.id, name: this.nameOf(church) });
  }

  protected onMovedToTrash(): void {
    this.isFinished = true;
    void this.router.navigate(['/dashboard/churches']);
  }

  /** Its name in the default language, which comes first and is required. */
  private nameOf(church: DashboardChurch): string {
    return church.translations[0]?.name ?? church.city;
  }
}
