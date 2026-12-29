import { Component, inject } from '@angular/core';
import { TrashedEvent } from '../../../core/models/dashboard-event';
import { EventTrashService } from '../../../core/services/event-trash.service';
import { formatDateRange } from '../../../shared/utils/dates';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { TrashConfig, TrashView } from '../../components/trash-view/trash-view';

/** The events in the trash, for owners: restore them or delete them for good. */
@Component({
  imports: [TrashView],
  selector: 'app-dashboard-events-trash-page',
  template: '<app-trash-view [config]="trash"></app-trash-view>',
})
export class DashboardEventsTrashPage {
  private readonly service = inject(EventTrashService);

  // TODO: i18n
  protected readonly trash: TrashConfig<TrashedEvent> = {
    list: this.service.events,
    restore: (id) => this.service.restore(id),
    deleteForGood: (id) => this.service.deleteForGood(id),
    nameOf: ({ title }) => title,
    detailOf: ({ startDate, endDate }) => formatDateRange(startDate, endDate ?? undefined),
    backLink: '/dashboard/events',
    backLabel: 'All events',
    intro:
      "Events here aren't on the website. After 90 days, the weekly clean-up deletes them for good.",
    emptyText: 'Events moved to the trash wait here for 90 days, in case you need them back.',
    deleteWarning: 'Its texts and its cover are deleted too.',
    // Not "on the website": it may have been a draft, or be over
    restoredMessage: (name) => `${name} was restored.`,
    restoreProblem: (code, name) =>
      code === 'EVENT_CHURCH_IN_TRASH'
        ? `${name} can't come back while its church is in the trash. Restore the church first.`
        : null,
  };

  constructor() {
    // The service keeps its list while the app is open, so another page or person may have changed
    // it. This does nothing the first time, while the list is still loading.
    this.service.events.reload();
    reloadOnReturn(this.service.events);
  }
}
