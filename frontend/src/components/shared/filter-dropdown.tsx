import { cn } from "@/lib/utils";

interface FilterDropdownProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  className?: string;
  ariaLabel?: string;
}

export function FilterDropdown({ label, value, onChange, options, className, ariaLabel }: FilterDropdownProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {label ? <span className="whitespace-nowrap font-label text-label-md text-on-surface-muted">{label}</span> : null}
      <select
        aria-label={ariaLabel ?? label ?? "Filter"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full cursor-pointer rounded border border-border bg-surface px-3 text-body-sm text-on-surface focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
