export function SkeletonCard() {
  return (
    <div className="bg-surface rounded-2xl overflow-hidden border border-cream/10 animate-pulse">
      <div className="aspect-[4/3] bg-carbon/80" />
      <div className="p-4 flex flex-col gap-3">
        <div className="h-4 bg-carbon/60 rounded-full w-3/4" />
        <div className="h-3 bg-carbon/60 rounded-full w-1/2" />
        <div className="flex gap-2">
          <div className="h-5 bg-carbon/60 rounded-full w-12" />
          <div className="h-5 bg-carbon/60 rounded-full w-16" />
        </div>
        <div className="h-10 bg-carbon/60 rounded-xl" />
      </div>
    </div>
  )
}

export function SkeletonSection() {
  return (
    <div className="px-4 py-6">
      <div className="h-5 bg-surface rounded-full w-40 mb-4 animate-pulse" />
      <div className="grid grid-cols-2 gap-3">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  )
}
