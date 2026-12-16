/** Kerangka loading halaman portal (fallback <Suspense>). */
export function PageFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-7 w-48 rounded-md bg-line/70" />
      <div className="h-36 rounded-lg border border-line bg-white" />
    </div>
  );
}
