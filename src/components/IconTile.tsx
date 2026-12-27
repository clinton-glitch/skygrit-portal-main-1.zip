import type { LucideIcon } from "lucide-react";

/* An icon on a rounded tile, for headings that sit in a group. */
export default function IconTile({ icon: Icon, className = "bg-mist text-deep" }: { icon: LucideIcon; className?: string }) {
  return <span aria-hidden className={`grid size-13 shrink-0 place-items-center rounded-xl ${className}`}><Icon className="size-6.5" /></span>;
}
