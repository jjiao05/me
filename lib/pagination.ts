export type PaginationToken = number | "ellipsis";

export function getPaginationTokens({
  page,
  totalPages,
  siblingCount = 1,
  boundaryCount = 1,
}: {
  page: number;
  totalPages: number;
  siblingCount?: number;
  boundaryCount?: number;
}): PaginationToken[] {
  const safeTotalPages = Math.max(0, Math.floor(totalPages));
  if (safeTotalPages <= 0) return [];
  if (safeTotalPages === 1) return [1];

  const safeSiblingCount = Math.max(0, Math.floor(siblingCount));
  const safeBoundaryCount = Math.max(0, Math.floor(boundaryCount));

  const safePage = Math.min(Math.max(1, Math.floor(page)), safeTotalPages);

  const maxVisiblePages = safeBoundaryCount * 2 + safeSiblingCount * 2 + 3;
  if (safeTotalPages <= maxVisiblePages) {
    return Array.from({ length: safeTotalPages }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(
    safePage - safeSiblingCount,
    safeBoundaryCount + 2
  );
  const rightSibling = Math.min(
    safePage + safeSiblingCount,
    safeTotalPages - safeBoundaryCount - 1
  );

  const tokens: PaginationToken[] = [];

  for (let p = 1; p <= safeBoundaryCount; p++) tokens.push(p);

  if (leftSibling > safeBoundaryCount + 2) {
    tokens.push("ellipsis");
  } else {
    for (let p = safeBoundaryCount + 1; p < leftSibling; p++) tokens.push(p);
  }

  for (let p = leftSibling; p <= rightSibling; p++) tokens.push(p);

  if (rightSibling < safeTotalPages - safeBoundaryCount - 1) {
    tokens.push("ellipsis");
  } else {
    for (
      let p = rightSibling + 1;
      p <= safeTotalPages - safeBoundaryCount;
      p++
    ) {
      tokens.push(p);
    }
  }

  for (
    let p = safeTotalPages - safeBoundaryCount + 1;
    p <= safeTotalPages;
    p++
  ) {
    tokens.push(p);
  }

  return tokens;
}
