import { requireAdmin } from "@/lib/auth";
import { setUserRole } from "../actions";
import { AdminNav } from "../admin-nav";

export default async function AdminUsersPage() {
  const { supabase, claims } = await requireAdmin();

  const [{ data: users, error }, { data: attempts }] = await Promise.all([
    supabase.from("profiles").select("id, username, role, created_at").order("created_at"),
    supabase.from("attempts").select("user_id, success"),
  ]);

  if (error) console.error("[admin] failed to load users:", error.message);

  const counts = new Map<string, { tries: number; wins: number }>();
  for (const a of attempts ?? []) {
    const c = counts.get(a.user_id) ?? { tries: 0, wins: 0 };
    c.tries++;
    if (a.success) c.wins++;
    counts.set(a.user_id, c);
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-6">
      <AdminNav email={claims.email} />
      <h2 className="mt-4 text-xl">Users ({users?.length ?? 0})</h2>
      {error && <p role="alert">Couldn&apos;t load the users.</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Username</th>
              <th className="p-2">Role</th>
              <th className="p-2">Joined</th>
              <th className="p-2">Attempts</th>
              <th className="p-2">Wins</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {(users ?? []).map((u) => {
              const c = counts.get(u.id);
              const isMe = u.id === claims.sub;
              const newRole = u.role === "admin" ? "user" : "admin";
              return (
                <tr key={u.id} className="border-b">
                  <td className="p-2">{u.username ?? "-"}</td>
                  <td className="p-2">{u.role}</td>
                  <td className="p-2">{u.created_at.slice(0, 10)}</td>
                  <td className="p-2">{c?.tries ?? 0}</td>
                  <td className="p-2">{c?.wins ?? 0}</td>
                  <td className="p-2">
                    {/* you can't change your own role, so there's always an admin left */}
                    {isMe ? (
                      <span className="opacity-70">you</span>
                    ) : (
                      <form action={setUserRole}>
                        <input type="hidden" name="user_id" value={u.id} />
                        <input type="hidden" name="role" value={newRole} />
                        <button type="submit" className="border px-2">
                          {newRole === "admin" ? "Make admin" : "Remove admin"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
