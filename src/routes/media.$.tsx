import { createFileRoute } from "@tanstack/react-router";

// Watch photos uploaded in the admin panel, served from R2 at /media/watches/….
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { servePhoto } = await import("@/server/catalogue.server");
        return servePhoto(params._splat ?? "");
      },
    },
  },
});
