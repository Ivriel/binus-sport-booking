"use server";

/** Server Actions UC-08 Manage Facilities & Schedules (FR-09, NFR Maintainability) — khusus Admin. */
import { refresh } from "next/cache";
import { ROUTE_ACCESS, requireSession } from "@/lib/auth";
import {
  addFacility,
  FacilityError,
  setStatus,
  updateFacility,
  type FacilitySavedResult,
  type FacilityStatusResult,
} from "@/lib/services/facility.service";
import { facilityFormSchema, facilityIdSchema, facilityStatusSchema } from "@/lib/validators";

const GENERIC_ERROR = "Terjadi gangguan saat menyimpan data fasilitas. Silakan coba lagi.";

export type FacilityFormValues = { facilityName: string; operatingStartTime: string; operatingEndTime: string };
export type SaveFacilityResult = { ok: true; result: FacilitySavedResult } | { ok: false; message: string };
export type SetFacilityStatusResult = { ok: true; result: FacilityStatusResult } | { ok: false; message: string };

function handleError(error: unknown, scope: string): { ok: false; message: string } {
  if (error instanceof FacilityError) return { ok: false, message: error.message };
  console.error(`[facility:${scope}]`, error);
  return { ok: false, message: GENERIC_ERROR };
}

/** addFacility — status awal Active + generate slot 7 hari ke depan. */
export async function addFacilityAction(values: FacilityFormValues): Promise<SaveFacilityResult> {
  await requireSession(ROUTE_ACCESS.admin);
  const parsed = facilityFormSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Data fasilitas tidak valid." };
  try {
    const result = await addFacility(parsed.data);
    refresh();
    return { ok: true, result };
  } catch (error) {
    return handleError(error, "add");
  }
}

/** updateFacility + setOperatingSchedule (hard delete slot Available di luar jam baru). */
export async function updateFacilityAction(facilityId: string, values: FacilityFormValues): Promise<SaveFacilityResult> {
  await requireSession(ROUTE_ACCESS.admin);
  const id = facilityIdSchema.safeParse(facilityId);
  const parsed = facilityFormSchema.safeParse(values);
  if (!id.success) return { ok: false, message: id.error.issues[0]?.message ?? "Fasilitas tidak valid." };
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Data fasilitas tidak valid." };
  try {
    const result = await updateFacility(id.data, parsed.data);
    refresh();
    return { ok: true, result };
  } catch (error) {
    return handleError(error, "update");
  }
}

/** setStatus (State Machine 9.3b) — soft delete via Maintenance/Cleaning/Inactive. */
export async function setFacilityStatusAction(facilityId: string, status: string): Promise<SetFacilityStatusResult> {
  await requireSession(ROUTE_ACCESS.admin);
  const parsed = facilityStatusSchema.safeParse({ facilityId, status });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Status tidak valid." };
  try {
    const result = await setStatus(parsed.data.facilityId, parsed.data.status);
    refresh();
    return { ok: true, result };
  } catch (error) {
    return handleError(error, "status");
  }
}
