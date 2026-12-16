import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireSession, roleHomePath } from "@/lib/auth";

/** `/` -> /login (belum masuk) atau dashboard sesuai peran (STYLE.md 1: tanpa landing page). */
async function RootRedirect(): Promise<null> {
  const session = await requireSession();
  redirect(roleHomePath(session.user.role));
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <RootRedirect />
    </Suspense>
  );
}
