import Image from "next/image";
import Link from "next/link";
import { Clock, Globe, MapPin, Phone, Users, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DirectoryItem } from "@/features/directory/directory-queries";
import {
  formatDistance,
  formatHours,
  getOpenStatus,
} from "@/features/directory/opening-hours";

type DirectoryItemProps = {
  item: DirectoryItem;
  now: Date;
  /** Where "Read more" goes. */
  readMoreHref: string;
};

function getWebsiteLabel(website: string) {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website;
  }
}

function OpenBadge({ item, now }: { item: DirectoryItem; now: Date }) {
  const status = getOpenStatus(
    item.displayData.hours,
    item.displayData.timeZone,
    now,
  );

  if (status === "unknown") return null;

  return (
    <Badge variant={status === "open" ? "default" : "secondary"}>
      {status === "open" ? "Open now" : "Closed now"}
    </Badge>
  );
}

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Clock;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-2">
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <span className="min-w-0 break-words">
        <span className="sr-only">{label}: </span>
        {children}
      </span>
    </li>
  );
}

function ItemImage({
  item,
  className,
}: {
  item: DirectoryItem;
  className: string;
}) {
  return (
    <Image
      src={item.imageUrl}
      alt=""
      width={480}
      height={320}
      unoptimized
      className={className}
    />
  );
}

/** Name, badges, description and every fact a visitor needs at a glance. */
function ItemBody({ item, now, readMoreHref }: DirectoryItemProps) {
  const { displayData } = item;
  const hours = formatHours(displayData.hours, displayData.timeZone);
  const description = displayData.description.join(". ");

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="space-y-2">
        <h2 className="text-lg leading-snug font-semibold break-words">
          {item.name}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {item.categories.map((category) => (
            <Badge key={category} variant="outline">
              {category}
            </Badge>
          ))}
          <OpenBadge item={item} now={now} />
          {item.distanceKm !== null ? (
            <Badge variant="secondary">
              {formatDistance(item.distanceKm)} away
            </Badge>
          ) : null}
        </div>
      </div>

      {description ? (
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}

      <ul className="space-y-1.5 text-sm">
        <Fact icon={MapPin} label="Address">
          {item.address}
        </Fact>
        {item.phone ? (
          <Fact icon={Phone} label="Phone">
            <a
              href={`tel:${item.phone.replace(/[^\d+]/g, "")}`}
              className="underline-offset-4 hover:underline"
            >
              {item.phone}
            </a>
          </Fact>
        ) : null}
        {item.website ? (
          <Fact icon={Globe} label="Website">
            <a
              href={item.website}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-4 hover:underline"
            >
              {getWebsiteLabel(item.website)}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Fact>
        ) : null}
        {hours ? (
          <Fact icon={Clock} label="Hours">
            {hours}
          </Fact>
        ) : null}
        {displayData.ageRange.length > 0 ? (
          <Fact icon={Users} label="Ages served">
            {displayData.ageRange.join(", ")}
          </Fact>
        ) : null}
        {displayData.waitTime ? (
          <Fact icon={Timer} label="Average wait">
            {displayData.waitTime}
          </Fact>
        ) : null}
      </ul>

      <div className="mt-auto pt-1">
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={readMoreHref} scroll={false} />}
        >
          Read more<span className="sr-only"> about {item.name}</span>
        </Button>
      </div>
    </div>
  );
}

export function DirectoryCard(props: DirectoryItemProps) {
  return (
    <article className="flex h-full flex-col gap-4 overflow-hidden rounded-xl border bg-card p-4">
      <ItemImage
        item={props.item}
        className="aspect-[3/2] w-full rounded-lg bg-muted object-cover"
      />
      <ItemBody {...props} />
    </article>
  );
}

export function DirectoryListRow(props: DirectoryItemProps) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row">
      <ItemImage
        item={props.item}
        className="aspect-[3/2] w-full rounded-lg bg-muted object-cover sm:w-48 sm:shrink-0"
      />
      <ItemBody {...props} />
    </article>
  );
}
