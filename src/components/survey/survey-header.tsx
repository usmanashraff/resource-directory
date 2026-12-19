type SurveyHeaderProps = {
  title: string;
  introText: string;
  deadlineText: string | null;
  contactName: string | null;
  contactEmail: string | null;
  /** The preview sits inside an admin page that already has an h1. */
  titleAs?: "h1" | "h2";
};

/** Title, introduction, deadline and contact shown above the questions. */
export function SurveyHeader({
  title,
  introText,
  deadlineText,
  contactName,
  contactEmail,
  titleAs: Title = "h1",
}: SurveyHeaderProps) {
  const contact = contactName ?? contactEmail;

  return (
    <header className="space-y-3">
      <Title className="text-2xl font-semibold break-words">{title}</Title>
      {introText ? <p className="whitespace-pre-line">{introText}</p> : null}
      {deadlineText ? (
        <p className="text-sm font-medium">{deadlineText}</p>
      ) : null}
      {contact ? (
        <p className="text-sm text-muted-foreground">
          Questions? Contact {contactName}
          {contactName && contactEmail ? " · " : null}
          {contactEmail ? (
            <a
              href={`mailto:${contactEmail}`}
              className="underline underline-offset-2 break-all"
            >
              {contactEmail}
            </a>
          ) : null}
        </p>
      ) : null}
    </header>
  );
}
