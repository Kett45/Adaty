import { FirstDayOfWeek } from '../../data/models';
import { toISODate } from '../../core/dateUtils';
import {
  getMonthKeyFromISO,
  getWeekNumberAndKey,
} from '../../core/goalNoteUtils';

export type WidgetType =
  | 'month-calendar'
  | 'today-habits'
  | 'month-goals'
  | 'week-goals'
  | 'combined-month-goals';

export type WidgetSize = 'compact' | 'medium' | 'large';

export interface WidgetInstance {
  id: string;
  type: WidgetType;
  size: WidgetSize;
  monthKey: string; // e.g. '2026-12' (independent per widget instance)
  weekKey: string;  // e.g. '2026-W49' (independent per widget instance)
  order: number;
}

export interface PendingWidgetSyncEvent {
  count: number;
  lastTitle: string;
  timestamp: number;
}

const WIDGETS_STORAGE_KEY = 'adaty_home_widgets_v1';
const WIDGET_PENDING_SYNC_KEY = 'adaty_pending_widget_sync_v1';

export function buildDefaultWidgetInstances(
  firstDay: FirstDayOfWeek,
  enableFifthWidget: boolean
): WidgetInstance[] {
  const todayISO = toISODate(new Date());
  const currentMonthKey = getMonthKeyFromISO(todayISO);
  const { weekKey: currentWeekKey } = getWeekNumberAndKey(todayISO, firstDay);

  const defaults: WidgetInstance[] = [
    {
      id: 'w_today_habits_1',
      type: 'today-habits',
      size: 'medium',
      monthKey: currentMonthKey,
      weekKey: currentWeekKey,
      order: 0,
    },
    {
      id: 'w_month_calendar_1',
      type: 'month-calendar',
      size: 'medium',
      monthKey: currentMonthKey,
      weekKey: currentWeekKey,
      order: 1,
    },
    {
      id: 'w_month_goals_1',
      type: 'month-goals',
      size: 'medium',
      monthKey: currentMonthKey,
      weekKey: currentWeekKey,
      order: 2,
    },
    {
      id: 'w_week_goals_1',
      type: 'week-goals',
      size: 'medium',
      monthKey: currentMonthKey,
      weekKey: currentWeekKey,
      order: 3,
    },
  ];

  if (enableFifthWidget) {
    defaults.push({
      id: 'w_combined_month_goals_1',
      type: 'combined-month-goals',
      size: 'large',
      monthKey: currentMonthKey,
      weekKey: currentWeekKey,
      order: 4,
    });
  }

  return defaults;
}

export function loadActiveWidgets(
  firstDay: FirstDayOfWeek,
  enableFifthWidget: boolean
): WidgetInstance[] {
  try {
    const raw = window.localStorage.getItem(WIDGETS_STORAGE_KEY);
    if (!raw) {
      const defaults = buildDefaultWidgetInstances(firstDay, enableFifthWidget);
      saveActiveWidgets(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw) as WidgetInstance[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const defaults = buildDefaultWidgetInstances(firstDay, enableFifthWidget);
      saveActiveWidgets(defaults);
      return defaults;
    }
    return parsed.sort((a, b) => a.order - b.order);
  } catch {
    return buildDefaultWidgetInstances(firstDay, enableFifthWidget);
  }
}

export function saveActiveWidgets(widgets: WidgetInstance[]): void {
  try {
    const normalized = widgets.map((w, idx) => ({ ...w, order: idx }));
    window.localStorage.setItem(
      WIDGETS_STORAGE_KEY,
      JSON.stringify(normalized)
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Records that the user checked a habit or goal inside a widget so the next time
 * HomeScreen is opened, the app's matching celebration animation plays.
 */
export function recordWidgetCheckForAppAnimation(itemTitle: string): void {
  try {
    const raw = window.sessionStorage.getItem(WIDGET_PENDING_SYNC_KEY);
    const prev: PendingWidgetSyncEvent = raw
      ? (JSON.parse(raw) as PendingWidgetSyncEvent)
      : { count: 0, lastTitle: '', timestamp: 0 };
    const next: PendingWidgetSyncEvent = {
      count: (prev.count || 0) + 1,
      lastTitle: itemTitle,
      timestamp: Date.now(),
    };
    window.sessionStorage.setItem(
      WIDGET_PENDING_SYNC_KEY,
      JSON.stringify(next)
    );
  } catch {
    // ignore
  }
}

/**
 * Consumes and clears any pending widget check event when HomeScreen opens.
 */
export function consumePendingWidgetCheckAnimation(): PendingWidgetSyncEvent | null {
  try {
    const raw = window.sessionStorage.getItem(WIDGET_PENDING_SYNC_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(WIDGET_PENDING_SYNC_KEY);
    const parsed = JSON.parse(raw) as PendingWidgetSyncEvent;
    if (parsed && parsed.count > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
