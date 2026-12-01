/** Placeholder while a page loads its data (used by the loading.tsx files). */
export function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse pt-10">
      <span className="sr-only">Đang tải…</span>
      <div className="h-10 w-2/3 max-w-md rounded-2xl bg-surface" />
      <div className="mt-4 h-4 w-1/2 max-w-sm rounded-full bg-surface" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <div className="aspect-[4/3] rounded-[20px] bg-surface" />
            <div className="mt-4 h-4 w-3/4 rounded-full bg-surface" />
            <div className="mt-2 h-4 w-1/2 rounded-full bg-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
