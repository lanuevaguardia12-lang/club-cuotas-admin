import { Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveFeeRefundPolicy } from "@/app/(dashboard)/fee-calculator/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { type FeeRefundPolicyRule } from "@/types/fee-calculator";

interface EditableRefundPolicyRow {
  id: string;
  fromPercent: string;
  toPercent: string;
  refundPercent: string;
}

export function RefundPolicyEditor({
  period,
  rules,
}: {
  period: string;
  rules: FeeRefundPolicyRule[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(() => rules.map(ruleToEditablePolicyRow));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  function updateRow(
    id: string,
    key: keyof Omit<EditableRefundPolicyRow, "id">,
    value: string,
  ) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [key]: value } : row)),
    );
  }

  function addRow() {
    setRows((current) => [
      ...current,
      {
        id: `new-${Date.now()}`,
        fromPercent: "0",
        toPercent: "100",
        refundPercent: "0",
      },
    ]);
  }

  function deleteRow(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  async function handleSave() {
    setSaving(true);
    setMessage("");

    try {
      await saveFeeRefundPolicy({
        period,
        rules: rows.map((row) => ({
          fromPercent: Number(row.fromPercent),
          toPercent: Number(row.toPercent),
          refundPercent: Number(row.refundPercent),
        })),
      });
      router.refresh();
      setMessage("Política guardada");
      window.setTimeout(() => setMessage(""), 2400);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <LoadingModal open={saving} description="Guardando política de devoluciones..." />

      <CardHeader>
        <CardTitle>Política de devoluciones</CardTitle>
        <p className="text-muted-foreground text-sm">
          Se aplica sobre la cuota base del mes anterior según asistencia. Los adicionales
          variables y los beneficios no modifican esa base.
        </p>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="grid gap-2">
          {rows.map((row) => (
            <div
              key={row.id}
              className="border-border bg-background grid gap-2 rounded-md border p-3 text-sm sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
            >
              <label className="grid gap-1">
                <span className="text-muted-foreground text-xs">Desde %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={row.fromPercent}
                  onChange={(event) =>
                    updateRow(row.id, "fromPercent", event.target.value)
                  }
                  className="border-input bg-card focus:ring-ring h-9 rounded-md border px-2 text-sm outline-none focus:ring-2"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-muted-foreground text-xs">Hasta %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={row.toPercent}
                  onChange={(event) => updateRow(row.id, "toPercent", event.target.value)}
                  className="border-input bg-card focus:ring-ring h-9 rounded-md border px-2 text-sm outline-none focus:ring-2"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-muted-foreground text-xs">Devolución %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  value={row.refundPercent}
                  onChange={(event) =>
                    updateRow(row.id, "refundPercent", event.target.value)
                  }
                  className="border-input bg-card focus:ring-ring h-9 rounded-md border px-2 text-sm outline-none focus:ring-2"
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Eliminar regla"
                disabled={rows.length === 1}
                onClick={() => deleteRow(row.id)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button type="button" variant="outline" onClick={addRow}>
            <Plus />
            Agregar regla
          </Button>
          <Button type="button" disabled={saving} onClick={handleSave}>
            <Save />
            Guardar política
          </Button>
          {message ? (
            <span className="text-primary text-sm font-medium">{message}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function ruleToEditablePolicyRow(
  rule: FeeRefundPolicyRule,
  index: number,
): EditableRefundPolicyRow {
  return {
    id: `rule-${index}`,
    fromPercent: String(rule.fromPercent),
    toPercent: String(rule.toPercent),
    refundPercent: String(rule.refundPercent),
  };
}
