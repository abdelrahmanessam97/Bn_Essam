const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_PAGE = 1_000_000;

export interface PageParams {
  page: number;
  limit: number;
  skip: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

function readInteger(value: unknown, fallback: number, max: number): number {
  const parsed =
    typeof value === "string" ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(parsed) ? Math.min(max, Math.max(1, parsed)) : fallback;
}

// Out-of-range values are moved to the nearest allowed value.
export function getPageParams(query: Record<string, unknown>): PageParams {
  const page = readInteger(query.page, 1, MAX_PAGE);
  const limit = readInteger(query.limit, DEFAULT_LIMIT, MAX_LIMIT);
  return { page, limit, skip: (page - 1) * limit };
}

export function buildPagination(
  { page, limit }: PageParams,
  total: number,
): Pagination {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
