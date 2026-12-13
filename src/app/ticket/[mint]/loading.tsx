export default function TicketLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading ticket">
      <div className="space-y-2">
        <div className="skeleton h-8 w-56 rounded" />
        <div className="skeleton h-4 w-80 max-w-full rounded" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-4">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton mt-2 h-6 w-32 rounded" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="skeleton h-4 w-64 rounded" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-5 w-full rounded" />
        ))}
      </div>
    </div>
  );
}
