import { EventSummary } from '../../core/models/event';
import { eventMapPlace, formatEventTimes } from './events';

// A Saturday
const START = '2027-01-16';
const PLACE = {
  church: null,
  venue: null,
  address: null,
  city: 'Porto',
  country: { code: 'PT', name: 'Portugal' },
  latitude: 41.1,
  longitude: -8.6,
};

describe('formatEventTimes', () => {
  it.each([
    [null, '19:00', '21:00', 'Saturday from 19:00 to 21:00'],
    [null, '19:00', null, 'Saturday at 19:00'],
    [null, null, '21:00', 'Saturday until 21:00'],
    ['2027-01-18', '18:00', '14:00', 'Starts Saturday at 18:00, ends Monday at 14:00'],
    ['2027-01-18', '18:00', null, 'Starts Saturday at 18:00'],
    ['2027-01-18', null, '14:00', 'Ends Monday at 14:00'],
  ])('with last day %s, from %s to %s: "%s"', (endDate, startTime, endTime, text) => {
    expect(formatEventTimes({ startDate: START, endDate, startTime, endTime })).toBe(text);
  });

  it('is null when no time is known', () => {
    const times = { startDate: START, endDate: null, startTime: null, endTime: null };
    expect(formatEventTimes(times)).toBeNull();
  });
});

describe('eventMapPlace', () => {
  const event = (place: object) =>
    ({ title: 'Conference', place: { ...PLACE, ...place } }) as EventSummary;

  it('names the pin after the venue, the church or the event', () => {
    const address = 'Rua X 1';
    const church = { slug: 'porto', name: 'Church in Porto' };
    expect(eventMapPlace(event({ address, venue: 'Hotel Example' }))?.name).toBe('Hotel Example');
    expect(eventMapPlace(event({ address, church }))?.name).toBe('Church in Porto');
    expect(eventMapPlace(event({ address }))?.name).toBe('Conference');
  });

  it('searches for the venue with its address when the position is not known', () => {
    const place = eventMapPlace(event({ venue: 'Hotel Example', address: 'Rua X 1' }));
    expect(place?.address).toBe('Hotel Example, Rua X 1');
  });

  // The position alone may be only the city's centre
  it('is null without an address or a venue', () => {
    expect(eventMapPlace(event({}))).toBeNull();
    const church = { slug: 'gijon', name: 'Church in Gijón' };
    expect(eventMapPlace(event({ church }))).toBeNull();
  });
});
