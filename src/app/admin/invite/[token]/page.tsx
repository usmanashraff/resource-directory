import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getInvitationState } from "@/features/admin/invitation-queries";
import { AcceptInvitationForm } from "./accept-invitation-form";

// The link carries a secret, so keep it out of search results and out of the
// Referer header of anything the page links to.
export const metadata: Metadata = {
  title: "Accept invitation",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type InvitePageProps = { params: Promise<{ token: string }> };

const problems = {
  invalid: {
    title: "This link is not valid",
    text: "Check that you opened the whole link from the email, or ask for a new invitation.",
  },
  used: {
    title: "This invitation was already used",
    text: "An account was created with this link. If that was you, sign in instead.",
  },
  expired: {
    title: "This invitation has expired",
    text: "Invitations last 48 hours. Ask the person who invited you to send a new one.",
  },
};

async function InviteContent({ params }: InvitePageProps) {
  await connection();

  const { token } = await params;
  const state = await getInvitationState(token);

  if (state.status !== "valid") {
    const problem = problems[state.status];

    return (
      <>
        <CardHeader>
          <CardTitle className="text-2xl">{problem.title}</CardTitle>
          <CardDescription>{problem.text}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin/login" />}
          >
            Go to sign in
          </Button>
        </CardContent>
      </>
    );
  }

  return (
    <>
      <CardHeader>
        <CardTitle className="text-2xl">Join the Resource Directory</CardTitle>
        <CardDescription>
          Choose your name and a password to finish setting up your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AcceptInvitationForm token={token} email={state.email} />
      </CardContent>
    </>
  );
}

export default function InvitePage({ params }: InvitePageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <Suspense
          fallback={
            <CardContent>
              <Skeleton className="h-72 w-full" />
            </CardContent>
          }
        >
          <InviteContent params={params} />
        </Suspense>
      </Card>
    </main>
  );
}
