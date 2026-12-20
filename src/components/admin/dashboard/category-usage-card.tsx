import { CategoryChart } from "@/components/admin/dashboard/category-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCategoryUsage } from "@/features/dashboard/category-usage";
import type { DateRange } from "@/features/dashboard/date-range";

const numberFormatter = new Intl.NumberFormat("en-US");

export async function CategoryUsageCard({ range }: { range: DateRange }) {
  const usage = await getCategoryUsage(range);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Most used categories</CardTitle>
        <CardDescription>
          {range.label}: filtered, searched for or opened by visitors.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {usage.items.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">No category activity</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Nobody used a category in this period. Try a wider one.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <CategoryChart items={usage.items} />
            <p className="text-sm text-muted-foreground">
              {numberFormatter.format(usage.total)}{" "}
              {usage.total === 1 ? "use" : "uses"} in total
              {usage.hiddenCount > 0
                ? `. ${usage.hiddenCount} less used {usage.hiddenCount === 1 ? "category is" : "categories are"} not shown.`
                : "."}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
