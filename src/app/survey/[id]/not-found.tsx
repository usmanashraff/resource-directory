export default function SurveyNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-2 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">This survey is not available</h1>
      <p className="text-muted-foreground">
        The link may be wrong, or the survey is not open for responses right
        now. Please check with the person who sent it to you.
      </p>
    </main>
  );
}
