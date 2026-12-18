import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  deleteCashFlowTransaction,
  saveCashFlowTransaction,
} from "@/app/(dashboard)/cash-flow/actions";
import {
  CASH_FLOW_SAVE_UNCONFIRMED,
  CASH_FLOW_DELETE_UNCONFIRMED,
} from "@/lib/cash-flow-errors";
import {
  type CashFlowScenario,
  type CashFlowTransaction,
  type CashFlowTransactionType,
} from "@/types/dashboard";
import {
  transactionSchema,
  type TransactionFormValues,
  getDefaultValues,
} from "@/lib/cash-flow/transaction-form";
import { scenarioLabels } from "@/lib/cash-flow/labels";

/** Conserva el estado de edición y limpia los datos al cambiar de mes o escenario. */
export function useTransactionEditor(period: string, activeScenario: CashFlowScenario) {
  const router = useRouter();
  const [editingId, setEditingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("");
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [playerSearch, setPlayerSearch] = useState("");
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
    setValue,
    watch,
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: getDefaultValues(period, activeScenario),
  });
  const repeatsMonthly = watch("repeatsMonthly");
  const transactionType = watch("type");
  const incomeKind = watch("incomeKind");
  const participantPlayerIds = watch("participantPlayerIds");
  const amount = watch("amount");
  const isFundraising = transactionType === "income" && incomeKind === "fundraising";
  useEffect(() => {
    setEditingId("");
    reset(getDefaultValues(period, activeScenario));
  }, [activeScenario, period, reset]);

  async function onSubmit(values: TransactionFormValues) {
    setMessage("");
    setMessageIsError(false);
    setLoadingMessage(
      values.id ? "Actualizando movimiento..." : "Guardando movimiento...",
    );
    const normalizedValues = values.repeatsMonthly
      ? values
      : {
          ...values,
          startPeriod: values.period,
          endPeriod: values.period,
        };

    try {
      const result = await saveCashFlowTransaction({
        ...normalizedValues,
        incomeKind: isFundraising ? "fundraising" : "general",
        participantPlayerIds: isFundraising ? values.participantPlayerIds : [],
      });
      if (!result.ok) {
        setMessageIsError(true);
        setMessage(result.message);
        return;
      }
      reset(getDefaultValues(period, activeScenario));
      setEditingId("");
      setMessage(
        result.warning ??
          (values.id
            ? `${scenarioLabels[activeScenario]} actualizado`
            : `${scenarioLabels[activeScenario]} guardado`),
      );
      router.refresh();
    } catch {
      setMessageIsError(true);
      setMessage(CASH_FLOW_SAVE_UNCONFIRMED);
    } finally {
      setLoadingMessage("");
    }
  }

  function handleEdit(transaction: CashFlowTransaction) {
    setEditingId(transaction.id);
    reset({
      id: transaction.id,
      date: transaction.date ?? `${transaction.period}-01`,
      period: transaction.period,
      type: transaction.type,
      concept: transaction.concept,
      amount: transaction.amount,
      repeatsMonthly: transaction.repeatsMonthly,
      startPeriod: transaction.startPeriod,
      endPeriod: transaction.endPeriod,
      notes: transaction.notes,
      scenario: transaction.scenario,
      incomeKind: transaction.incomeKind ?? "general",
      participantPlayerIds: transaction.participantPlayerIds ?? [],
    });
    document
      .getElementById("cash-flow-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditingId("");
    reset(getDefaultValues(period, activeScenario));
  }

  function startInitialBalance(type: CashFlowTransactionType) {
    setEditingId("");
    reset({
      ...getDefaultValues(period, activeScenario),
      concept:
        type === "income" ? "Saldo inicial de caja" : "Ajuste saldo inicial negativo",
      date: `${period}-01`,
      period: period,
      type,
      notes:
        activeScenario === "draft"
          ? "Saldo inicial hipotetico cargado como punto de partida del borrador."
          : "Saldo real de caja cargado como punto de partida.",
    });
    document
      .getElementById("cash-flow-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleDelete(transaction: CashFlowTransaction) {
    if (!window.confirm(`¿Eliminar ${transaction.concept}?`)) {
      return;
    }

    setDeletingId(transaction.id);
    setMessage("");
    setMessageIsError(false);
    setLoadingMessage(`Eliminando ${transaction.concept}...`);

    try {
      const result = await deleteCashFlowTransaction(transaction.id);
      if (!result.ok) {
        setMessageIsError(true);
        setMessage(result.message);
        return;
      }
      setMessage(result.warning ?? "Movimiento eliminado");
      router.refresh();
    } catch {
      setMessageIsError(true);
      setMessage(CASH_FLOW_DELETE_UNCONFIRMED);
    } finally {
      setDeletingId("");
      setLoadingMessage("");
    }
  }

  return {
    editingId,
    loadingMessage,
    deletingId,
    handleDelete,
    handleEdit,
    startInitialBalance,
    transactionType,
    repeatsMonthly,
    amount,
    participantPlayerIds,
    isFundraising,
    playerSearch,
    setPlayerSearch,
    errors,
    handleSubmit,
    onSubmit,
    register,
    setValue,
    cancelEdit,
    message,
    messageIsError,
    isSubmitting,
  };
}
