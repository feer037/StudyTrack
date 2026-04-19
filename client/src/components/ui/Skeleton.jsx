export function Skeleton({ className = '' }) {
  return <div className={`bg-[#1a2235] rounded animate-pulse ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="bg-[#0B1121] border border-[#1a2235] rounded-xl p-5">
      <Skeleton className="h-4 w-24 mb-3" />
      <Skeleton className="h-8 w-32 mb-2" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}
