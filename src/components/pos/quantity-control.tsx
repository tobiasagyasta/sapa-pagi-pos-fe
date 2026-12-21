import { Minus, Plus } from "lucide-react";

export function QuantityControl({ name, quantity, onChange, disabled }: {
  name: string; quantity: number; onChange: (quantity: number) => void; disabled?: boolean;
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-green-700 bg-card text-green-800 shadow-sm">
      <button disabled={disabled} aria-label={`Kurangi ${name}`} onClick={() => onChange(quantity - 1)}
        className="grid size-11 place-items-center"><Minus className="size-4" /></button>
      <span className="min-w-4 text-center text-sm font-bold tabular-nums">{quantity}</span>
      <button disabled={disabled} aria-label={`Tambah ${name}`} onClick={() => onChange(quantity + 1)}
        className="grid size-11 place-items-center"><Plus className="size-4" /></button>
    </div>
  );
}
