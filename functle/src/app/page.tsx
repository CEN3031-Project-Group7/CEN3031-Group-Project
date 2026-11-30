import { redirect } from "next/navigation";

// the game lives on /game for now, send people straight there
export default function Home() {
  redirect("/game");
}
