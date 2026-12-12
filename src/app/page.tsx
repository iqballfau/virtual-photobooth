import { redirect } from "next/navigation";

export default function HomePage() {
  const defaultSlug = process.env.NEXT_PUBLIC_DEFAULT_EVENT_SLUG || "fatimah-naufal";
  redirect(`/${defaultSlug}`);
}