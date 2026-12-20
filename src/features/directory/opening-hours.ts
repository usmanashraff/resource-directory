import type { DisplayData } from "@/features/resource/resource-data";
import { formatTime } from "@/features/survey/response-display";

const days = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export type OpenStatus = "open" | "closed" | "unknown";

function toMinutes(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);

  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The weekday (0 = Sunday) and minutes since midnight in a time zone. */
function getLocalTime(now: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const get = (type: string) =>
      parts.find((part) => part.type === type)?.value ?? "";
    const day = days.indexOf(
      get("weekday").toLowerCase() as (typeof days)[number],
    );

    if (day === -1) return null;

    return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
  } catch {
    // An unknown time zone name.
    return null;
  }
}

/** Whether a weekday falls in the range, which may run over the weekend. */
function isInDayRange(day: number, start: number, end: number) {
  return start <= end ? day >= start && day <= end : day >= start || day <= end;
}

/** Whether the place is open at a moment, in its own time zone. */
export function getOpenStatus(
  hours: DisplayData["hours"],
  timeZone: DisplayData["timeZone"],
  now: Date,
): OpenStatus {
  if (!hours || !timeZone) return "unknown";

  const startDay = days.indexOf(hours.startDay as (typeof days)[number]);
  const endDay = days.indexOf(hours.endDay as (typeof days)[number]);
  const open = toMinutes(hours.startTime);
  const close = toMinutes(hours.endTime);
  const local = getLocalTime(now, timeZone.value);

  if (
    startDay === -1 ||
    endDay === -1 ||
    open === null ||
    close === null ||
    !local
  ) {
    return "unknown";
  }

  if (open === close) return "unknown";

  if (open < close) {
    return isInDayRange(local.day, startDay, endDay) &&
      local.minutes >= open &&
      local.minutes < close
      ? "open"
      : "closed";
  }

  // Hours that run past midnight: the evening belongs to the day it opened,
  // and the early morning to the day before.
  const yesterday = (local.day + 6) % 7;
  const evening =
    isInDayRange(local.day, startDay, endDay) && local.minutes >= open;
  const morning =
    isInDayRange(yesterday, startDay, endDay) && local.minutes < close;

  return evening || morning ? "open" : "closed";
}

/** "Mon - Fri, 9:00 AM - 5:00 PM (Central Time (CT))" for the card. */
export function formatHours(
  hours: DisplayData["hours"],
  timeZone: DisplayData["timeZone"],
) {
  if (!hours) return null;

  const dayText =
    hours.startDay === hours.endDay
      ? capitalise(hours.startDay)
      : `${capitalise(hours.startDay)} to ${capitalise(hours.endDay)}`;
  const timeText = `${formatTime(hours.startTime)} - ${formatTime(hours.endTime)}`;

  return `${dayText}, ${timeText}${timeZone ? ` (${timeZone.label})` : ""}`;
}

/** Kilometres as miles, since the directory lists US addresses. */
export function formatDistance(kilometres: number) {
  const miles = kilometres * 0.621371;

  return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
}
