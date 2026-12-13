"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

interface TooltipProps {
  content: string;
  side?: "right" | "top" | "bottom";
  disabled?: boolean;
  children: React.ReactNode;
}

export function Tooltip({
  content,
  side = "top",
  disabled = false,
  children,
}: TooltipProps) {
  const [open, setOpen] = useState(false);

  if (disabled || !content) {
    return <>{children}</>;
  }

  const positionClasses =
    side === "right"
      ? "left-full top-1/2 -translate-y-1/2 ml-2.5"
      : side === "bottom"
      ? "top-full left-1/2 -translate-x-1/2 mt-2"
      : "bottom-full left-1/2 -translate-x-1/2 mb-2";

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.12 }}
            role="tooltip"
            className={`pointer-events-none fixed-tooltip absolute z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg ${positionClasses}`}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
