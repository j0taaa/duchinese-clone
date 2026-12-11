import { X } from "lucide-react";

import { SheetClose } from "@/components/ui/sheet";

export function ReaderSheetClose() {
  return (
    <SheetClose
      aria-label="Close"
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <X aria-hidden="true" className="size-4" />
    </SheetClose>
  );
}
