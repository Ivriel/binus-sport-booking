import { connection, type NextRequest } from "next/server";
import { resetDemoData } from "@/db/seed";
import { getSession, ROUTE_ACCESS } from "@/lib/auth";

const NO_STORE = { "Cache-Control": "no-store" };

/** Tolak permintaan lintas situs (lapisan tambahan di atas cookie SameSite=Lax). */
function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // klien non-browser (curl) tetap wajib membawa cookie sesi Admin
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/**
 * POST /api/demo/reset — kembalikan seluruh data ke kondisi demo awal (Object Diagram 8.3a & 8.3b),
 * dengan tanggal booking contoh disinkronkan ke hari berjalan WIB. Khusus Admin, eksplisit saja.
 * Sesi akun demo yang sedang aktif dipertahankan agar Admin tidak ikut ter-logout.
 */
export async function POST(request: NextRequest) {
  await connection();
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan lintas situs ditolak." }, { status: 403, headers: NO_STORE });
  }
  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Sesi tidak valid. Silakan masuk kembali." }, { status: 401, headers: NO_STORE });
  }
  if (!(ROUTE_ACCESS.admin as readonly string[]).includes(session.user.role)) {
    return Response.json({ error: "Hanya Admin yang dapat mereset data demo." }, { status: 403, headers: NO_STORE });
  }

  try {
    const summary = await resetDemoData(undefined, { preserveSessions: true });
    return Response.json({ ok: true, summary }, { headers: NO_STORE });
  } catch (error) {
    console.error("[demo:reset]", error);
    return Response.json({ error: "Gagal mereset data demo. Coba lagi." }, { status: 500, headers: NO_STORE });
  }
}
