import Image from "next/image";
import type { SurveyDefinition } from "@/features/survey/survey-definition";
import {
  resolveAnswer,
  type StoredAnswers,
} from "@/features/survey/response-display";
import { getImageUrl } from "@/lib/storage";

type Section = {
  title: string | null;
  items: SurveyDefinition["fields"];
};

/** Groups fields under the section headings of the survey. */
function groupBySection(fields: SurveyDefinition["fields"]) {
  const sections: Section[] = [{ title: null, items: [] }];

  for (const field of fields) {
    if (field.type === "SECTION_HEADING") {
      sections.push({ title: field.label, items: [] });
    } else {
      sections.at(-1)?.items.push(field);
    }
  }

  return sections.filter((section) => section.items.length > 0);
}

function Answer({
  field,
  answers,
  imagePath,
}: {
  field: SurveyDefinition["fields"][number];
  answers: StoredAnswers;
  imagePath: string | null;
}) {
  if (field.type === "IMAGE_UPLOAD") {
    return imagePath ? (
      <Image
        src={getImageUrl(imagePath)}
        alt={`${field.label}, uploaded by the respondent`}
        width={400}
        height={300}
        unoptimized
        className="h-auto max-h-64 w-auto max-w-full rounded-lg border object-contain"
      />
    ) : (
      <span className="text-muted-foreground">No image</span>
    );
  }

  const resolved = resolveAnswer(field, answers);

  if (resolved.kind === "na") return <span>N/A</span>;

  if (resolved.kind === "empty") {
    return <span className="text-muted-foreground">No answer</span>;
  }

  return (
    <span className="break-words whitespace-pre-line">
      {resolved.values.join(", ")}
    </span>
  );
}

type ResponseAnswersProps = {
  definition: SurveyDefinition;
  answers: StoredAnswers;
  imagePath: string | null;
};

/** Every answer of a response, labelled as in the version it was given for. */
export function ResponseAnswers({
  definition,
  answers,
  imagePath,
}: ResponseAnswersProps) {
  return (
    <div className="space-y-6">
      {groupBySection(definition.fields).map((section, index) => (
        <section key={section.title ?? index} className="space-y-3">
          {section.title ? (
            <h3 className="border-b pb-1 text-base font-semibold">
              {section.title}
            </h3>
          ) : null}
          <dl className="space-y-3">
            {section.items.map((field) => (
              <div key={field.key}>
                <dt className="text-sm text-muted-foreground">{field.label}</dt>
                <dd className="mt-0.5">
                  <Answer
                    field={field}
                    answers={answers}
                    imagePath={imagePath}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
