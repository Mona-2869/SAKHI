import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadImage } from "@/lib/storage";
import { StorageImage } from "./StorageImage";

export function ImageField({ userId, value, onChange }: { userId: string; value?: string | null; onChange: (p: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <StorageImage path={value} alt="Preview" className="h-20 w-20 rounded-lg" />
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={busy} asChild>
          <label className="cursor-pointer">
            {busy ? "Uploading…" : value ? "Change photo" : "Upload photo"}
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              setBusy(true);
              try { onChange(await uploadImage(userId, f)); } catch (err) { toast.error((err as Error).message); }
              setBusy(false);
            }} />
          </label>
        </Button>
        {value && <Button type="button" variant="ghost" onClick={() => onChange(null)}>Remove</Button>}
      </div>
    </div>
  );
}
