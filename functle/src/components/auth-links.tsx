import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { createClient } from "@/lib/supabase/server";

// small login / account links for the top of the game page
export async function AuthLinks() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return (
      <nav className="flex items-center gap-4 text-sm">
        <Link href="/login?next=/game" className="underline">Log in</Link>
        <Link href="/signup" className="underline">Sign up</Link>
      </nav>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", data.claims.sub)
    .maybeSingle();

  return (
    <nav className="flex items-center gap-4 text-sm">
      <Link href="/account" className="underline">{profile?.username ?? "Account"}</Link>
      <SignOutButton />
    </nav>
  );
}
