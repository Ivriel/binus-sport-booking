import type { UserRole } from "@/db/schema";

/** Data pengguna minimal yang dikirim ke komponen klien shell portal. */
export type PortalUser = {
  userId: string;
  binusId: string;
  name: string;
  email: string;
  role: UserRole;
};
