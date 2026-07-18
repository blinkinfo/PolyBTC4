// PolyBTC — UI Components: Badge
"use client";

export function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "success" | "danger" | "warning" | "info";
}) {
  const colors: Record<string, string> = {
    neutral: "bg-[#1a1d23] text-gray-300",
    success: "bg-green-600/20 text-green-400",
    danger: "bg-red-600/20 text-red-400",
    warning: "bg-yellow-600/20 text-yellow-400",
    info: "bg-blue-600/20 text-blue-400",
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${colors[variant]}`}>
      {children}
    </span>
  );
}
