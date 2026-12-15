import { cn } from "@/lib/utils";
import { getPaginationTokens } from "@/lib/pagination";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type PaginationControlsProps = {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
  className?: string;
};

export function PaginationControls({
  page,
  totalPages,
  hrefForPage,
  className,
}: PaginationControlsProps) {
  const safeTotalPages = Math.max(1, Math.floor(totalPages));
  if (safeTotalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, Math.floor(page)), safeTotalPages);

  const isPrevDisabled = safePage <= 1;
  const isNextDisabled = safePage >= safeTotalPages;

  return (
    <Pagination className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href={isPrevDisabled ? undefined : hrefForPage(safePage - 1)}
            className={cn(isPrevDisabled && "pointer-events-none opacity-50")}
            aria-disabled={isPrevDisabled}
            tabIndex={isPrevDisabled ? -1 : undefined}
          />
        </PaginationItem>

        {getPaginationTokens({
          page: safePage,
          totalPages: safeTotalPages,
        }).map((token, idx) =>
          token === "ellipsis" ? (
            <PaginationItem key={`e-${idx}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={token}>
              <PaginationLink
                href={hrefForPage(token)}
                isActive={token === safePage}
              >
                {token}
              </PaginationLink>
            </PaginationItem>
          )
        )}

        <PaginationItem>
          <PaginationNext
            href={isNextDisabled ? undefined : hrefForPage(safePage + 1)}
            className={cn(isNextDisabled && "pointer-events-none opacity-50")}
            aria-disabled={isNextDisabled}
            tabIndex={isNextDisabled ? -1 : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
