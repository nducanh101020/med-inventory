export function RightAlignedMonoCell({ value }: { value: string }) {
  return (
    <span className="block text-right font-mono tabular-nums">{value}</span>
  );
}
