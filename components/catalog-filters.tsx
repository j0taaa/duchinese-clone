import { Search } from "lucide-react";
import { FilterPills } from "@/components/page";

export function CatalogFilters<T extends string>({
  label, placeholder, query, onQuery, onSearch, pending, options, value, onLevel,
}: {
  label: string;
  placeholder: string;
  query: string;
  onQuery: (text: string) => void;
  onSearch: () => void;
  pending: boolean;
  options: { value: T; label: string }[];
  value: T;
  onLevel: (level: T) => void;
}) {
  return (
    <div className="sticky top-14 z-30 -mx-4 mb-3 flex min-w-0 flex-col gap-3 bg-background px-4 pb-4 pt-1 sm:mx-0 sm:px-0 md:top-16 lg:flex-row lg:items-center lg:gap-5">
      <form role="search" aria-busy={pending} onSubmit={event => {
        event.preventDefault();
        onSearch();
      }} className="flex h-11 min-w-0 items-center rounded-xl border border-input bg-surface focus-within:border-primary lg:w-80 lg:shrink-0">
        <input type="search" aria-label={label} value={query} maxLength={120} onChange={e => onQuery(e.target.value)}
          placeholder={placeholder} className="h-full min-w-0 flex-1 px-3 text-base outline-none placeholder:text-muted-foreground sm:text-sm" />
        <button type="submit" aria-label="Search" className="grid size-10 place-items-center rounded-lg text-ink-soft hover:text-primary">
          <Search size={18} />
        </button>
      </form>
      <FilterPills label="HSK level" options={options} value={value} onChange={onLevel} className="min-w-0 py-0.5 lg:shrink-0" />
    </div>
  );
}
