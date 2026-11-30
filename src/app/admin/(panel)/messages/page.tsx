import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { CONTACT_TOPICS, label } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import { deleteMessage, markMessage } from "../../actions";

interface Message { id: number; name: string; email: string; topic: string; message: string; is_read: number; created_at: string }

export default async function MessagesPage() {
  await requireAdmin();
  const rows = await query<Message>("SELECT * FROM messages ORDER BY is_read ASC, created_at DESC LIMIT 300");
  return (
    <>
      <h1 className="text-3xl">Messages</h1>
      <p className="mt-1 text-sm text-ink-2">Sent through the contact form. Reply from your own email.</p>
      <ul className="mt-6 space-y-3">
        {rows.map((m) => (
          <li key={m.id} className={`rounded-2xl border bg-surface p-5 ${m.is_read ? "border-line" : "border-navy/40 shadow-[var(--shadow-card)]"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{!m.is_read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-red align-middle" aria-label="Unread" />}{m.name}
                  <a href={`mailto:${m.email}`} className="ml-2 font-normal text-navy underline">{m.email}</a></p>
                <p className="text-xs text-ink-3">{label(CONTACT_TOPICS, m.topic)} · {formatDateTime(m.created_at.replace(" ", "T"))} UTC</p>
              </div>
              <div className="flex gap-2">
                <form action={markMessage.bind(null, m.id, !m.is_read)}><button className="btn btn-outline btn-sm">{m.is_read ? "Mark unread" : "Mark read"}</button></form>
                <form action={deleteMessage.bind(null, m.id)}><button className="btn btn-sm text-bad hover:bg-red/10">Delete</button></form>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-ink-2">{m.message}</p>
          </li>
        ))}
        {!rows.length && <li className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-3">No messages yet.</li>}
      </ul>
    </>
  );
}
