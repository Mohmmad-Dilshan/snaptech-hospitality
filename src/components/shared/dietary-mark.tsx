function getDietaryColors(type: string): { border: string; dot: string } {
  if (type === "non_veg") return { border: "border-red-600", dot: "bg-red-600" };
  if (type === "egg") return { border: "border-amber-600", dot: "bg-amber-600" };
  return { border: "border-emerald-700", dot: "bg-emerald-700" };
}

export function DietaryMark({ type }: Readonly<{ type: string }>) {
  const { border, dot } = getDietaryColors(type);
  return (
    <span
      title={type.replace("_", " ")}
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    </span>
  );
}
