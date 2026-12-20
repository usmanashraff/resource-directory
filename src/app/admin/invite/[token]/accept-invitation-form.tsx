"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptInvitationAction } from "@/features/admin/accept-invitation-action";

type AcceptInvitationFormProps = { token: string; email: string };

type FieldProps = {
  name: "name" | "password" | "confirmPassword";
  label: string;
  type?: "text" | "password";
  autoComplete: string;
  hint?: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

function Field({
  name,
  label,
  type = "text",
  autoComplete,
  hint,
  value,
  error,
  onChange,
}: FieldProps) {
  const id = `accept-${name}`;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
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

export function AcceptInvitationForm({
  token,
  email,
}: AcceptInvitationFormProps) {
  const [values, setValues] = useState({
    name: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  const set = (name: keyof typeof values) => (value: string) =>
    setValues((current) => ({ ...current, [name]: value }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await acceptInvitationAction(token, values);

      if (result.ok) {
        setIsDone(true);
        return;
      }

      setErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors ? null : result.error);
    });
  }

  if (isDone) {
    return (
      <div className="space-y-4 text-center" role="status">
        <CircleCheck
          aria-hidden="true"
          className="mx-auto size-10 text-primary"
        />
        <p className="font-medium">Your account is ready.</p>
        <Button nativeButton={false} render={<Link href="/admin/login" />}>
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="accept-email">Email</Label>
        <Input id="accept-email" value={email} readOnly />
      </div>
      <Field
        name="name"
        label="Your name"
        autoComplete="name"
        value={values.name}
        error={errors.name}
        onChange={set("name")}
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 12 characters."
        value={values.password}
        error={errors.password}
        onChange={set("password")}
      />
      <Field
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        value={values.confirmPassword}
        error={errors.confirmPassword}
        onChange={set("confirmPassword")}
      />
      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
