import { NextRequest, NextResponse } from "next/server";

function extractJoinUrl(text?: string | null): string | null {
  if (!text) return null;
  const m = text.match(/https?:\/\/[^\s"<>]+(zoom\.us|meet\.google\.com|teams\.microsoft\.com|facetime\.apple\.com)[^\s"<>]*/i);
  if (m) return m[0];
  const anyUrl = text.match(/https?:\/\/[^\s"<>]+/i);
  return anyUrl ? anyUrl[0] : null;
}

function parseIcsDate(raw: string): { iso: string; allDay: boolean } | null {
  const val = raw.trim();
  const mDt = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (mDt) {
    const [, y, mo, d, h, mi, s, z] = mDt;
    const iso = z === "Z" ? `${y}-${mo}-${d}T${h}:${mi}:${s}Z` : `${y}-${mo}-${d}T${h}:${mi}:${s}`;
    return { iso, allDay: false };
  }
  const mDay = val.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (mDay) {
    const [, y, mo, d] = mDay;
    return { iso: `${y}-${mo}-${d}T09:00:00`, allDay: true };
  }
  return null;
}

function parseIcs(icsText: string) {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
  const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
  const horizon = Date.now() + 180 * 24 * 3600 * 1000;
  const events: { title: string; start_time: string; end_time: string; description: string; url: string | null; all_day: boolean }[] = [];

  for (const rawBlock of blocks) {
    const block = rawBlock.split("END:VEVENT")[0] || "";
    const getField = (name: string) => {
      const rx = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, "mi");
      const m = block.match(rx);
      return m ? m[1].replace(/\\n/g, "\n").replace(/\\,/g, ",").trim() : "";
    };
    const summary = getField("SUMMARY") || "Untitled Meeting";
    const dtStart = getField("DTSTART");
    const dtEnd = getField("DTEND");
    const desc = getField("DESCRIPTION");
    const loc = getField("LOCATION");
    const urlField = getField("URL");

    const parsedStart = parseIcsDate(dtStart);
    if (!parsedStart) continue;
    const startTs = Date.parse(parsedStart.iso);
    if (Number.isNaN(startTs) || startTs < cutoff || startTs > horizon) continue;

    const parsedEnd = dtEnd ? parseIcsDate(dtEnd) : null;
    const endIso = parsedEnd && !Number.isNaN(Date.parse(parsedEnd.iso)) && Date.parse(parsedEnd.iso) > startTs
      ? parsedEnd.iso
      : new Date(startTs + 45 * 60 * 1000).toISOString();

    const joinUrl = extractJoinUrl(urlField) || extractJoinUrl(loc) || extractJoinUrl(desc);
    events.push({
      title: summary,
      start_time: new Date(startTs).toISOString(),
      end_time: new Date(Date.parse(endIso)).toISOString(),
      description: [loc, desc].filter(Boolean).join(" - ").slice(0, 500),
      url: joinUrl,
      all_day: parsedStart.allDay,
    });
  }
  events.sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
  return events.slice(0, 120);
}

function isSafeExternalUrl(rawUrl: string): URL | null {
  try {
    const normalized = rawUrl.trim().replace(/^webcals?:\/\//i, "https://");
    const u = new URL(normalized);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return u;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = typeof body?.url === "string" ? body.url : "";
    const parsedUrl = isSafeExternalUrl(rawUrl);
    if (!parsedUrl) {
      return NextResponse.json({ error: "Please enter a valid public https:// or webcal:// calendar URL." }, { status: 400 });
    }

    const res = await fetch(parsedUrl.toString(), {
      headers: { "User-Agent": "Planner2027-CalendarSync/1.0", Accept: "text/calendar, text/plain, */*" },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ error: `Calendar server returned HTTP ${res.status}. Make sure the calendar is set to public.` }, { status: 502 });
    }

    const text = await res.text();
    if (!text.includes("BEGIN:VCALENDAR")) {
      return NextResponse.json({ error: "That link did not return a valid .ics calendar feed." }, { status: 422 });
    }

    const events = parseIcs(text);
    return NextResponse.json({ events });
  } catch {
    return NextResponse.json({ error: "Failed to fetch calendar feed. Check the URL and try again." }, { status: 500 });
  }
}
