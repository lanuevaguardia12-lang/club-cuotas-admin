import "server-only";
import type {
  EquipmentAssignment,
  CreateEquipmentAssignmentInput,
} from "@/types/equipment";
import { AppRecordStore } from "@/services/database/app-record-store";
import { createId } from "@/services/database/records/shared/id";

export async function getEquipmentAssignments(): Promise<EquipmentAssignment[]> {
  return new AppRecordStore().list("equipment-assignments");
}

export async function createEquipmentAssignment(
  input: CreateEquipmentAssignmentInput,
): Promise<void> {
  const assignment: EquipmentAssignment = {
    ...input,
    id: createId("equipment"),
    createdAt: new Date().toISOString(),
  };
  await new AppRecordStore().save("equipment-assignments", assignment.id, assignment);
}

export async function deleteEquipmentAssignment(assignmentId: string): Promise<void> {
  await new AppRecordStore().remove("equipment-assignments", assignmentId);
}
