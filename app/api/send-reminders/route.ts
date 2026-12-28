import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const nowIso = new Date().toISOString();
  const [tasksRes, eventsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, remind_at, user_email")
      .eq("completed", false)
      .eq("reminder_sent", false)
      .not("remind_at", "is", null)
      .lte("remind_at", nowIso),
    supabase
      .from("calendar_events")
      .select("id, title, start_time, remind_at, reminder_offset, user_email")
      .eq("reminder_sent", false)
      .not("remind_at", "is", null)
      .lte("remind_at", nowIso),
  ]);

  let sentCount = 0;

  for (const task of tasksRes.data ?? []) {
    if (!task.user_email || !process.env.RESEND_API_KEY) continue;
    const res = await fetch("https://resend.com", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "2027 Life Planner <onboarding@resend.dev>",
        to: [task.user_email],
        subject: `Reminder: ${task.title}`,
        html: `<div style="font-family:sans-serif;padding:20px;background:#082E36;color:#fff;border-radius:16px;">
          <h2 style="color:#FDBA74;margin:0 0 8px;">2027 Life Planner Reminder</h2>
          <p style="font-size:16px;margin:0 0 12px;">${task.title}</p>
          <p style="font-size:12px;color:#A5F3FC;">Scheduled for ${new Date(task.remind_at).toLocaleString()}</p>
        </div>`,
      }),
    });
    if (res.ok) {
      await supabase.from("tasks").update({ reminder_sent: true }).eq("id", task.id);
      sentCount++;
    }
  }

  for (const ev of eventsRes.data ?? []) {
    if (!ev.user_email || !process.env.RESEND_API_KEY) continue;
    const res = await fetch("https://resend.com", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "2027 Life Planner <onboarding@resend.dev>",
        to: [ev.user_email],
        subject: `Upcoming Event: ${ev.title}`,
        html: `<div style="font-family:sans-serif;padding:20px;background:#082E36;color:#fff;border-radius:16px;">
          <h2 style="color:#FDBA74;margin:0 0 8px;">Event Reminder (${ev.reminder_offset})</h2>
          <p style="font-size:16px;margin:0 0 12px;">${ev.title}</p>
          <p style="font-size:12px;color:#A5F3FC;">Event time: ${new Date(ev.start_time).toLocaleString()}</p>
        </div>`,
      }),
    });
    if (res.ok) {
      await supabase.from("calendar_events").update({ reminder_sent: true }).eq("id", ev.id);
      sentCount++;
    }
  }

  return NextResponse.json({
    checked: (tasksRes.data?.length ?? 0) + (eventsRes.data?.length ?? 0),
    sent: sentCount,
  });
}
