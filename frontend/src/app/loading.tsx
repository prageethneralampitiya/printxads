export default function Loading() {
  return (
    <div className="bg-dark-canvas min-h-[75vh] text-white">
      {/* Slim glowing violet top progress bar */}
      <div className="fixed inset-x-0 top-16 z-50 h-[2.5px] overflow-hidden bg-white/10 lg:top-14">
        <div
          className="h-full w-1/2 animate-pulse rounded-full"
          style={{
            background: "linear-gradient(90deg, transparent, #5b46f6, #a799ff, #38bdf8, transparent)",
          }}
        />
      </div>

      {/* Instant dark-canvas page skeleton */}
      <div className="container-x py-16">
        <div className="h-3 w-32 animate-pulse rounded-full bg-[#5b46f6]/35" />
        <div className="mt-4 h-10 w-72 max-w-full animate-pulse rounded-xl bg-white/10" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded-lg bg-white/[0.06]" />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
            >
              <div className="aspect-[4/3] animate-pulse bg-white/[0.05]" />
              <div className="space-y-2.5 p-5">
                <div className="h-5 w-3/4 animate-pulse rounded-md bg-white/10" />
                <div className="h-3.5 w-full animate-pulse rounded-md bg-white/[0.06]" />
                <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-white/[0.06]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
