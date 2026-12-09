import type { SelectHTMLAttributes } from "react";

import { IconChevronDown } from "./icons";

export function SelectControl({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={className ? `select-control ${className}` : "select-control"}>
      <select {...props} />
      <IconChevronDown className="select-chevron" width={14} height={14} />
    </div>
  );
}
