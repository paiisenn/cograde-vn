/**
 * Perf Layer P3: Auto Server Route Pre-Warmer (Next.js 15 instrumentation hook)
 * In development, sequentially warms key V2 routes after boot so first clicks
 * hit already-compiled chunks without saturating CPU.
 */
export async function register() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.NEXT_RUNTIME !== "nodejs"
  ) {
    return;
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const routesToWarm = [
    "/",
    "/login",
    "/dashboard",
    "/dashboard/classes",
    "/dashboard/grade/preview",
    "/dashboard/billing",
    "/student/dashboard",
    "/report/demo",
  ];

  setTimeout(() => {
    void (async () => {
      for (const route of routesToWarm) {
        try {
          await fetch(`${baseUrl}${route}`, {
            method: "GET",
            redirect: "manual",
            headers: { "x-cograde-prewarm": "1" },
          });
        } catch {
          // Ignore network errors if dev server port differs or shuts down
          break;
        }
      }
    })();
  }, 1500);
}
