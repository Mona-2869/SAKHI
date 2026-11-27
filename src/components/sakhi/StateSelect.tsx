import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATES } from "@/lib/constants";

export function StateSelect({ value, onChange, placeholder = "Select state", allowAll }: { value?: string | null; onChange: (v: string) => void; placeholder?: string; allowAll?: boolean }) {
  return (
    <Select value={value || (allowAll ? "all" : "")} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value="all">All states</SelectItem>}
        {STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
