import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";

export function AdminNav({ email }: { email?: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <nav className="flex items-center gap-4">
        <h1 className="text-2xl">Admin</h1>
        <Link href="/admin" className="underline">
          Puzzles
        </Link>
        <Link href="/admin/users" className="underline">
          Users
        </Link>
        <Link href="/game" className="underline">
          Game
        </Link>
      </nav>
      <div className="flex items-center gap-4">
        {email && <span className="text-sm opacity-70">{email}</span>}
        <SignOutButton />
      </div>
    </header>
  );
}
