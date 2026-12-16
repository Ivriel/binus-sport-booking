/** Kelompok peran (PRD bagian 3) — modul murni tanpa dependensi request, aman dipakai service layer. */
import type { UserRole } from "@/db/schema";

/** Registered User pada Use Case Diagram 7.1 — satu-satunya peran yang boleh memesan (UC-03). */
export const REGISTERED_USER_ROLES: UserRole[] = ["Student", "Lecturer", "Staff"];
