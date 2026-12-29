import { Component, inject } from '@angular/core';
import { TrashedChurch } from '../../../core/models/dashboard-church';
import { ChurchTrashService } from '../../../core/services/church-trash.service';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { TrashConfig, TrashView } from '../../components/trash-view/trash-view';

/** The churches in the trash, for owners: restore them or delete them for good. */
@Component({
  imports: [TrashView],
  selector: 'app-dashboard-churches-trash-page',
  template: '<app-trash-view [config]="trash"></app-trash-view>',
})
export class DashboardChurchesTrashPage {
  private readonly service = inject(ChurchTrashService);

  // TODO: i18n
  protected readonly trash: TrashConfig<TrashedChurch> = {
    list: this.service.churches,
    restore: (id) => this.service.restore(id),
    deleteForGood: (id) => this.service.deleteForGood(id),
    nameOf: ({ name }) => name,
    detailOf: ({ city, country }) => `${city}, ${country.name}`,
    backLink: '/dashboard/churches',
    backLabel: 'All churches',
    intro:
      "Churches here aren't on the website. After 90 days, the weekly clean-up deletes them for good.",
    emptyText: 'Churches moved to the trash wait here for 90 days, in case you need them back.',
    deleteWarning: 'Its texts, meetings and photos are deleted too.',
    restoredMessage: (name) => `${name} is back on the website.`,
  };

  constructor() {
    // The service keeps its list while the app is open, so another page or person may have changed
    // it. This does nothing the first time, while the list is still loading.
    this.service.churches.reload();
    reloadOnReturn(this.service.churches);
  }
}
