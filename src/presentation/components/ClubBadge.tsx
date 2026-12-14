/* eslint-disable @next/next/no-img-element -- small remote logos, no optimization needed */
export function ClubBadge({ name, logo, size = 28 }: { name: string | null; logo: string | null; size?: number }) {
  const label = name ?? "?";
  if (logo) {
    return <img src={logo} alt="" width={size} height={size} className="shrink-0 object-contain" loading="lazy" />;
  }
  const initials = label
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-200 font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
    >
      {initials}
    </span>
  );
}
