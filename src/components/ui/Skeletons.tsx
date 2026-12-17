import { cn } from "@/lib/utils";

export function PosterSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex-shrink-0 w-[150px] sm:w-[170px] lg:w-[190px]", className)}>
      <div className="skeleton aspect-[2/3] w-full rounded-2xl" />
      <div className="mt-2.5 space-y-2 px-0.5">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-4 w-full rounded" />
      </div>
    </div>
  );
}

export function RowSkeleton({ title }: { title?: string }) {
  return (
    <section className="py-2">
      <div className="container-shell">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            {title ? (
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h2>
            ) : (
              <div className="skeleton h-7 w-48 rounded-lg" />
            )}
            <div className="skeleton mt-2 h-4 w-64 rounded" />
          </div>
        </div>
      </div>
      <div className="flex gap-4 overflow-hidden px-4 sm:px-6 lg:px-10 xl:px-14">
        {Array.from({ length: 8 }).map((_, i) => (
          <PosterSkeleton key={i} />
        ))}
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative h-[78vh] min-h-[560px] w-full overflow-hidden bg-[#09090B]">
      <div className="skeleton absolute inset-0 rounded-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/40 to-transparent" />
      <div className="container-shell relative flex h-full items-end pb-16">
        <div className="max-w-2xl space-y-4">
          <div className="skeleton h-5 w-32 rounded-full" />
          <div className="skeleton h-14 w-[min(520px,90vw)] rounded-xl" />
          <div className="skeleton h-4 w-full rounded" />
          <div className="skeleton h-4 w-4/5 rounded" />
          <div className="flex gap-3 pt-2">
            <div className="skeleton h-12 w-36 rounded-xl" />
            <div className="skeleton h-12 w-40 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DetailsSkeleton() {
  return (
    <div className="min-h-screen">
      <div className="relative h-[60vh] min-h-[420px] w-full">
        <div className="skeleton absolute inset-0 rounded-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/50 to-transparent" />
      </div>
      <div className="container-shell -mt-24 relative space-y-4 pb-16">
        <div className="skeleton h-10 w-96 max-w-full rounded-lg" />
        <div className="skeleton h-4 w-full max-w-2xl rounded" />
        <div className="skeleton h-4 w-5/6 max-w-2xl rounded" />
        <div className="skeleton h-4 w-4/6 max-w-2xl rounded" />
      </div>
    </div>
  );
}
