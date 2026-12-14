import { redirect } from "next/navigation";

/** The middleware sends signed-in visitors to /chat; everyone else signs in first. */
export default function Home() {
  redirect("/login");
}
