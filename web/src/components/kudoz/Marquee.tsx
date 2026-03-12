export function Marquee({ text }: { text: string }) {
  return (
    <div className="overflow-hidden bg-[#1A0F05] h-9 flex items-center">
      <div className="animate-marquee whitespace-nowrap flex">
        {[0, 1].map((i) => (
          <span
            key={i}
            className="font-heading text-sm uppercase tracking-widest text-[oklch(0.90_0.18_95)] px-4"
          >
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
