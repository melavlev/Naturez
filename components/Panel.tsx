import type { ReactNode } from "react";

type PanelProps = {
  children: ReactNode;
  /** Dotted screentone behind the content */
  tone?: boolean;
  className?: string;
  as?: "section" | "div" | "article";
};

/** A manga panel: ink frame on paper, optional screentone. */
export function Panel({ children, tone = false, className = "", as: Tag = "section" }: PanelProps) {
  return (
    <Tag
      className={`relative overflow-hidden border-[2.5px] border-ink bg-card ${className}`}
    >
      {tone ? <div aria-hidden="true" className="screentone absolute inset-0 opacity-20" /> : null}
      <div className="relative">{children}</div>
    </Tag>
  );
}
