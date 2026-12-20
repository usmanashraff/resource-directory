"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryUsage } from "@/features/dashboard/category-usage";

const rowHeight = 40;
const chartPadding = 48;

/**
 * Horizontal bars, so long category names stay readable on a phone. The
 * values are also in a list for screen readers, which cannot read a picture.
 */
export function CategoryChart({ items }: { items: CategoryUsage[] }) {
  return (
    <>
      <div
        role="img"
        aria-label="Bar chart of category use, most used first. The same numbers are listed below."
        style={{ height: items.length * rowHeight + chartPadding }}
        className="w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={items}
            layout="vertical"
            margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
          >
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={96}
              tick={{ fontSize: 12 }}
              interval={0}
            />
            <Tooltip cursor={{ fill: "var(--muted)" }} />
            <Bar
              dataKey="count"
              name="Uses"
              fill="var(--primary)"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ol className="sr-only">
        {items.map((item) => (
          <li key={item.name}>
            {item.name}: {item.count}
          </li>
        ))}
      </ol>
    </>
  );
}
