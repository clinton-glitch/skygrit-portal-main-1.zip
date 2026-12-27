import type { ReactNode } from "react";

const styles = {
  primary: "bg-white text-navy hover:bg-blue-10",
  secondary:
    "text-white inset-ring-[1.5px] inset-ring-blue-40 hover:bg-blue-80 hover:inset-ring-blue-30",
};

type Props = {
  href: string;
  look?: keyof typeof styles;
  className?: string;
  children: ReactNode;
};

export default function ButtonLink({
  href,
  look = "primary",
  className = "",
  children,
}: Props) {
  return (
    <a
      href={href}
      className={`inline-flex min-h-14 items-center justify-center rounded-lg px-7 text-label transition-colors duration-200 ${styles[look]} ${className}`}
    >
      {children}
    </a>
  );
}
