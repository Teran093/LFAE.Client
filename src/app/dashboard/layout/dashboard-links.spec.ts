import { DASHBOARD_NAV, DashboardLinkGroup, visibleGroups } from './dashboard-links';

/** Every link label left, group by group, to compare whole lists at once. */
function labels(groups: DashboardLinkGroup[]): string[][] {
  return groups.map((group) => group.links.map((link) => link.label));
}

describe('visibleGroups', () => {
  const ownerOnly = ['Users', 'Activity'];

  it('hides the owner-only sections from editors and contributors', () => {
    for (const role of ['editor', 'contributor'] as const) {
      const shown = labels(visibleGroups(DASHBOARD_NAV, role)).flat();
      expect(shown).not.toContain('Users');
      expect(shown).not.toContain('Activity');
      expect(shown).toContain('Events');
    }
  });

  it('shows the owner every section', () => {
    expect(labels(visibleGroups(DASHBOARD_NAV, 'owner'))).toEqual(labels(DASHBOARD_NAV));
    expect(labels(visibleGroups(DASHBOARD_NAV, 'owner')).flat()).toEqual(
      expect.arrayContaining(ownerOnly),
    );
  });

  it('shows only the open sections when nobody is signed in', () => {
    const shown = labels(visibleGroups(DASHBOARD_NAV, undefined)).flat();
    expect(shown).not.toContain('Users');
    expect(shown).toContain('Home');
  });

  it('drops a group left without links', () => {
    const groups: DashboardLinkGroup[] = [
      {
        label: 'Content',
        links: [{ label: 'Events', link: '/e', icon: 'phosphorHouse', description: '' }],
      },
      {
        label: 'Settings',
        links: [
          {
            label: 'Users',
            link: '/u',
            icon: 'phosphorUsers',
            description: '',
            roles: ['owner'],
          },
        ],
      },
    ];
    expect(visibleGroups(groups, 'editor').map((group) => group.label)).toEqual(['Content']);
  });

  it('treats an empty list as "nobody", like roleGuard', () => {
    const groups: DashboardLinkGroup[] = [
      {
        label: 'Settings',
        links: [{ label: 'X', link: '/x', icon: 'phosphorHouse', description: '', roles: [] }],
      },
    ];
    expect(visibleGroups(groups, 'owner')).toEqual([]);
  });
});
