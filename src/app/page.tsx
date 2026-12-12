import { redirect } from "next/navigation";
import { DEFAULT_EVENT_SLUG } from "@/lib/eventInfo";

// Hanya menangani "/" persis; /admin dan /api/* adalah rute terpisah dan tidak terpengaruh.
export default function HomePage() {
  redirect(`/${DEFAULT_EVENT_SLUG}`);
}
