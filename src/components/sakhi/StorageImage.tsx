import { ImageIcon } from "lucide-react";
import { useImageUrl } from "@/lib/storage";
import { cn } from "@/lib/utils";

export function StorageImage({ path, alt, className }: { path?: string | null | undefined; alt: string; className?: string | undefined }) {
  const url = useImageUrl(path);
  if (!url) return <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}><ImageIcon className="h-8 w-8" /></div>;
  return <img src={url} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}
