import { renderStudioIcon } from "../icon";
import { pngBuffersToIco } from "@/lib/pngToIco";

const FAVICON_SIZES = [16, 32, 48] as const;

export async function GET() {
  const images = await Promise.all(
    FAVICON_SIZES.map(async (size) => {
      const response = await renderStudioIcon(size);
      return {
        size,
        png: new Uint8Array(await response.arrayBuffer()),
      };
    }),
  );

  const ico = await pngBuffersToIco(images);
  return new Response(Uint8Array.from(ico), {
    headers: {
      "Content-Type": "image/x-icon",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
