import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { saveFeeCalculatorCost } from "@/app/(dashboard)/fee-calculator/actions";
import { type FeeCalculatorCost, type FeeCalculatorData } from "@/types/fee-calculator";
import {
  costSchema,
  type CostFormValues,
  type CostSubmitValues,
} from "@/lib/fee-calculator/cost-form-schema";
import {
  type CostTemplate,
  getDefaultCostValues,
  getCostTemplate,
} from "@/lib/fee-calculator/cost-templates";

export function useCostEditor(
  data: FeeCalculatorData,
  setLoadingMessage: (message: string) => void,
) {
  const router = useRouter();
  const [savingMessage, setSavingMessage] = useState("");
  const [costError, setCostError] = useState("");
  const [editingCostName, setEditingCostName] = useState("");
  const {
    formState: { errors, isSubmitting, isDirty },
    handleSubmit,
    register,
    reset,
    watch,
  } = useForm<CostFormValues, unknown, CostSubmitValues>({
    resolver: zodResolver(costSchema),
    defaultValues: getDefaultCostValues(data),
  });
  const editingCostId = watch("id");
  const selectedType = watch("type");
  const assignmentMode = watch("assignmentMode");
  const assignedPlayerIds = watch("assignedPlayerIds") ?? [];
  const activePlayers = useMemo(
    () =>
      data.players
        .filter((player) => player.status === "active")
        .sort((left, right) => left.name.localeCompare(right.name, "es")),
    [data.players],
  );
  async function handleSaveCost(values: CostSubmitValues) {
    setSavingMessage("");
    setCostError("");
    const isEditing = Boolean(editingCostName && values.id);
    const selectedAssignedPlayerIds =
      values.assignmentMode === "custom" ? values.assignedPlayerIds : [];
    const costInput = {
      ...values,
      id: isEditing ? values.id : undefined,
      assignedPlayerIds: selectedAssignedPlayerIds,
      splitBetween: values.splitBetween,
    };

    setLoadingMessage(isEditing ? "Actualizando costo..." : "Guardando costo...");

    try {
      await saveFeeCalculatorCost(costInput);
      reset(getDefaultCostValues(data));
      setEditingCostName("");
      setSavingMessage(isEditing ? "Costo actualizado" : "Costo guardado");
      router.refresh();
      window.setTimeout(() => setSavingMessage(""), 2200);
    } catch (cause) {
      setCostError(
        cause instanceof Error ? cause.message : "No se pudo guardar el costo.",
      );
    } finally {
      setLoadingMessage("");
    }
  }

  function applyTemplate(template: CostTemplate) {
    reset(getCostTemplate(data, template));
    setEditingCostName("");
  }
  function handleEditCost(cost: FeeCalculatorCost) {
    setCostError("");
    reset({
      id: cost.id,
      name: cost.name,
      type: cost.type,
      period: cost.startPeriod,
      amount: cost.amount,
      splitBetween: cost.splitBetween,
      assignedPlayerIds: cost.assignedPlayerIds,
      assignmentMode: cost.assignedPlayerIds.length > 0 ? "custom" : "all_active",
      forecastUnits: cost.forecastUnits,
      notes: cost.notes,
    });
    setEditingCostName(cost.name);
    window.setTimeout(
      () =>
        document
          .getElementById("fee-cost-form")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      0,
    );
  }

  function cancelEdit() {
    reset(getDefaultCostValues(data));
    setEditingCostName("");
    setCostError("");
  }

  return {
    editingCostId,
    editingCostName,
    activePlayers,
    applyTemplate,
    cancelEdit,
    handleEditCost,
    handleSubmit,
    handleSaveCost,
    register,
    errors,
    selectedType,
    assignmentMode,
    assignedPlayerIds,
    isSubmitting,
    isDirty,
    costError,
    savingMessage,
  };
}
