"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateResourceAction } from "@/features/resource/resource-actions";
import type { ResourceForEdit } from "@/features/resource/resource-queries";

type ResourceEditFormProps = {
  resource: ResourceForEdit;
  categories: { id: number; name: string }[];
  closeHref: string;
};

type TextFieldProps = {
  name: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  maxLength: number;
  inputMode?: "text" | "decimal" | "tel" | "url";
  onChange: (value: string) => void;
};

function TextField({
  name,
  label,
  value,
  error,
  hint,
  maxLength,
  inputMode,
  onChange,
}: TextFieldProps) {
  const id = `resource-${name}`;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        maxLength={maxLength}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ResourceEditForm({
  resource,
  categories,
  closeHref,
}: ResourceEditFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    name: resource.name,
    address: resource.address,
    phone: resource.phone ?? "",
    website: resource.website ?? "",
    latitude: resource.latitude === null ? "" : String(resource.latitude),
    longitude: resource.longitude === null ? "" : String(resource.longitude),
    newCategory: "",
  });
  const [categoryIds, setCategoryIds] = useState(resource.categoryIds);
  const [isActive, setIsActive] = useState(resource.isActive);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const set = (name: keyof typeof values) => (value: string) =>
    setValues((current) => ({ ...current, [name]: value }));

  function toggleCategory(id: number, checked: boolean) {
    setCategoryIds((current) =>
      checked ? [...current, id] : current.filter((item) => item !== id),
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await updateResourceAction(resource.id, {
        ...values,
        categoryIds,
        isActive,
      });

      if (result.ok) {
        toast.success("Resource saved");
        router.push(closeHref, { scroll: false });
        router.refresh();
        return;
      }

      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField
        name="name"
        label="Name"
        maxLength={200}
        value={values.name}
        error={errors.name}
        onChange={set("name")}
      />
      <TextField
        name="address"
        label="Address"
        maxLength={300}
        value={values.address}
        error={errors.address}
        hint="If you change the address and leave the position as it is, it is looked up again."
        onChange={set("address")}
      />
      <TextField
        name="phone"
        label="Phone"
        maxLength={40}
        inputMode="tel"
        value={values.phone}
        error={errors.phone}
        onChange={set("phone")}
      />
      <TextField
        name="website"
        label="Website"
        maxLength={300}
        inputMode="url"
        value={values.website}
        error={errors.website}
        onChange={set("website")}
      />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Categories</legend>
        {categories.length > 0 ? (
          <div className="grid gap-1 sm:grid-cols-2">
            {categories.map((category) => (
              <label
                key={category.id}
                className="flex min-h-11 items-center gap-3 rounded-lg border px-3"
              >
                <Checkbox
                  checked={categoryIds.includes(category.id)}
                  onCheckedChange={(checked) =>
                    toggleCategory(category.id, checked)
                  }
                />
                <span className="break-words">{category.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No categories yet.</p>
        )}
        {errors.categoryIds ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.categoryIds}
          </p>
        ) : null}
      </fieldset>
      <TextField
        name="newCategory"
        label="Add a new category"
        maxLength={100}
        value={values.newCategory}
        error={errors.newCategory}
        hint="Optional. It is created and chosen for this resource."
        onChange={set("newCategory")}
      />

      <fieldset className="space-y-4 rounded-xl border p-4">
        <legend className="px-1 text-sm font-medium">Map position</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="latitude"
            label="Latitude"
            maxLength={20}
            inputMode="decimal"
            value={values.latitude}
            error={errors.latitude}
            onChange={set("latitude")}
          />
          <TextField
            name="longitude"
            label="Longitude"
            maxLength={20}
            inputMode="decimal"
            value={values.longitude}
            error={errors.longitude}
            onChange={set("longitude")}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Used to sort by distance. Without a position a resource is only left
          out of distance sorting.
        </p>
      </fieldset>

      <label className="flex min-h-11 items-center gap-3 rounded-lg border px-3">
        <Checkbox
          checked={isActive}
          onCheckedChange={(checked) => setIsActive(checked)}
        />
        <span>Show this resource to the public</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save resource"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => router.push(closeHref, { scroll: false })}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
