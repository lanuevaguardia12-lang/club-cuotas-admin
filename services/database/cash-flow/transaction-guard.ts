import { CashFlowInputError } from "@/lib/cash-flow-errors";
import { isPlayerPaidExpenseTransaction } from "@/lib/cash-flow/transaction-source";
import { hasActiveFundraisingBenefits } from "@/lib/fundraising";
import type { CashFlowTransaction } from "@/types/dashboard";
import type { FundraisingBenefitApplication } from "@/types/fundraising";

/** Un gasto de jugador o una recaudación ya aplicada se corrige desde su registro de origen. */
export async function assertTransactionEditable(
  transaction: CashFlowTransaction | undefined,
  operation: "edit" | "delete",
  readBenefits: () => Promise<FundraisingBenefitApplication[]>,
) {
  if (!transaction) return;
  if (isPlayerPaidExpenseTransaction(transaction)) {
    throw new CashFlowInputError(
      operation === "edit"
        ? "Este gasto se administra desde su registro de jugador y no se puede editar aquí."
        : "Este gasto se administra desde su registro de jugador y no se puede eliminar aquí.",
    );
  }
  if (
    transaction.incomeKind === "fundraising" &&
    hasActiveFundraisingBenefits(await readBenefits(), transaction.id)
  ) {
    throw new CashFlowInputError(
      operation === "edit"
        ? "Esta recaudación ya tiene beneficios aplicados y no se puede modificar."
        : "Esta recaudación ya tiene beneficios aplicados y no se puede eliminar.",
    );
  }
}
