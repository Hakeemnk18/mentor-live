/** Small coral number for "something is waiting". Renders nothing for zero. */
export default function CountBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} ${label}`}
      className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B5E] text-[10px] font-bold text-[#2A1650] align-middle"
    >
      {count}
    </span>
  );
}
