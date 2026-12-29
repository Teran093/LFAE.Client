import {
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardEvent } from '../../../core/models/dashboard-event';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { todayIso } from '../../../shared/utils/dates';
import { lastValue } from '../../../shared/utils/last-value';
import { canTrashEvents } from '../../../shared/utils/roles';
import { EditHeader } from '../../components/edit-header/edit-header';
import { EventCover } from '../../components/event-cover/event-cover';
import { EventForm } from '../../components/event-form/event-form';
import { EventPublishing } from '../../components/event-publishing/event-publishing';
import { MoveToTrashDialog } from '../../components/move-to-trash-dialog/move-to-trash-dialog';

/** One event: its form, and whether it is on the website. Every signed-in user edits it. */
@Component({
  imports: [
    Button,
    EditHeader,
    EmptyState,
    EventCover,
    EventForm,
    EventPublishing,
    IconDirective,
    MoveToTrashDialog,
  ],
  selector: 'app-dashboard-event-page',
  templateUrl: './dashboard-event-page.html',
  host: { class: 'block' },
})
export class DashboardEventPage {
  private readonly form = viewChild(EventForm);
  private readonly cover = viewChild(EventCover);
  private readonly trashDialog = viewChild(MoveToTrashDialog);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly eventService = inject(DashboardEventService);
  private readonly notifications = inject(NotificationService);
  private readonly languageList = inject(LanguageService).languages;
  private readonly countryList = inject(CountryService).countries;
  private readonly churchList = inject(DashboardChurchService).churches;

  /** The form's lists: undefined until they load, and kept if a later reload fails. */
  protected readonly languages = lastValue(this.languageList);
  protected readonly countries = lastValue(this.countryList);
  protected readonly churches = lastValue(this.churchList);

  /** Undefined on /events/new. */
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? undefined;
  protected readonly isNew = this.id === undefined;
  protected readonly detail = this.eventService.detailResource(() => this.id);
  protected readonly loadedEvent = lastValue(this.detail);
  /** The event as it was last saved here. */
  private readonly savedEvent = signal<DashboardEvent | null>(null);
  protected readonly canTrash = computed(() => canTrashEvents(this.auth.user()?.role));
  /** The event, or null for a new one and until it loads. */
  protected readonly event = computed(() => this.savedEvent() ?? this.loadedEvent() ?? null);
  /** Changed here before the event is loaded again. */
  protected readonly isPublished = linkedSignal(() => this.event()?.published ?? false);
  protected readonly isPublishing = signal(false);

  protected readonly isOver = computed(() => {
    const event = this.event();
    return event !== null && (event.endDate ?? event.startDate) < todayIso();
  });

  protected readonly isGone = computed(() => {
    const error = this.detail.error();
    return error instanceof AppError && error.code === 'RESOURCE_NOT_FOUND';
  });

  private readonly resources = [this.languageList, this.countryList, this.churchList, this.detail];
  protected readonly hasFailed = computed(() =>
    this.resources.some((resource) => resource.error()),
  );

  /** Whether the form is on the page: there is something to save. */
  protected readonly hasForm = computed(() => this.form() !== undefined);
  protected readonly isSavingCover = signal(false);
  /** isLoading: the cover is loaded again when someone else changed it. */
  protected readonly isBusy = computed(
    () => (this.form()?.isSaving() ?? false) || this.isSavingCover() || this.detail.isLoading(),
  );
  /** The form gets it uncalled, and calls it when saving: at first the cover isn't ready. */
  protected readonly isCoverChanged = computed(() => this.cover()?.isChanged() ?? false);
  // TODO: i18n
  protected readonly saveStatus = computed(() => {
    if (this.isSavingCover() && this.isCoverChanged()) {
      return 'Saving the cover…';
    }
    return this.form()?.hasChanges() || this.isCoverChanged() ? 'Unsaved changes' : '';
  });

  protected readonly heading = computed(() => {
    const event = this.event();
    if (event) {
      return this.titleOf(event);
    }
    return this.isNew ? 'New event' : 'Event'; // TODO: i18n
  });

  /** In the trash: there is nothing left to lose. */
  private isFinished = false;
  private isDestroyed = false;
  /** The message on screen about the last try to save, to take it away when it's out of date. */
  private noticeId: number | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      this.dismissNotice();
    });
    inject(UnsavedChangesService).watch(() => !this.isFinished && this.hasChanges());
    // Another page or person may have changed them. It does nothing while they are still loading
    this.countryList.reload();
    this.churchList.reload();
  }

  /** Loads again only what failed. */
  protected retry(): void {
    for (const resource of this.resources) {
      if (resource.error()) {
        resource.reload();
      }
    }
  }

  /**
   * The event is saved; now its cover. The page stays open: publishing the event is the next step,
   * and it is here.
   */
  protected async onSaved(event: DashboardEvent): Promise<void> {
    // From here on, saving again changes this event: a new one must not be added twice
    this.savedEvent.set(event);
    this.isSavingCover.set(true);
    const problem = await this.cover()!.save(event.id);
    this.isSavingCover.set(false);
    if (this.isDestroyed) {
      return;
    }
    if (problem) {
      this.showError(`The event was saved, but not its cover. ${problem}`); // TODO: i18n
      return;
    }
    // TODO: i18n
    const what = this.isNew ? 'added as a draft' : 'saved';
    this.notifications.success(`${this.titleOf(event)} was ${what}.`);
    if (this.isNew) {
      // replaceUrl: the browser's "back" doesn't return to an empty form
      void this.router.navigate(['/dashboard/events', event.id], { replaceUrl: true });
    }
  }

  // TODO: i18n (messages)
  protected async setPublished(published: boolean): Promise<void> {
    const event = this.event();
    if (!event) {
      return;
    }
    this.dismissNotice();
    if (published && this.hasChanges()) {
      this.noticeId = this.notifications.info('Save your changes first, then publish the event.');
      return;
    }
    this.isPublishing.set(true);
    try {
      await firstValueFrom(this.eventService.setPublished(event.id, published), {
        defaultValue: undefined,
      });
      this.isPublished.set(published);
      const now = published ? 'now on the website' : 'no longer on the website';
      this.notifications.success(`${this.titleOf(event)} is ${now}.`);
    } catch (error) {
      let message = "That couldn't be changed. Check your connection and try again.";
      if (error instanceof AppError) {
        // Shown here: the global handler must not notify again
        error.markAsHandled();
        if (error.code === 'RESOURCE_NOT_FOUND') {
          message = 'Someone has moved this event to the trash.';
        }
      }
      this.showError(message);
    } finally {
      this.isPublishing.set(false);
    }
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

  protected askToMove(event: DashboardEvent): void {
    this.trashDialog()?.open({ id: event.id, name: this.titleOf(event) });
  }

  protected onMovedToTrash(): void {
    this.isFinished = true;
    void this.router.navigate(['/dashboard/events']);
  }

  private hasChanges(): boolean {
    return (this.form()?.hasChanges() ?? false) || (this.cover()?.hasChanges() ?? false);
  }

  /** Its title in the default language, which comes first and is required. */
  private titleOf(event: DashboardEvent): string {
    return event.translations[0]?.title ?? event.slug;
  }
}
