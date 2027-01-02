import { renderStudioIcon } from "../../icon";

const ALLOWED = new Set([16, 32, 48, 192]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> },
) {
  const { size: raw } = await params;
  const size = Number(raw);
  if (!ALLOWED.has(size)) {
    return new Response("Not found", { status: 404 });
  }
  return renderStudioIcon(size);
}
