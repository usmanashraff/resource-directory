"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SurveyForEditor } from "@/features/survey/survey-queries";
import { mappingToSlotValues } from "@/features/survey/card-mapping";
import { SurveyCardMappingForm } from "./survey-card-mapping-form";
import { SurveyFieldsPanel } from "./survey-fields-panel";
import { SurveyPreview } from "./survey-preview";
import { SurveyPublishPanel, type PublishInfo } from "./survey-publish-panel";
import { SurveySettingsForm } from "./survey-settings-form";

type SurveyEditorProps = { survey: SurveyForEditor; publishInfo: PublishInfo };

export function SurveyEditor({ survey, publishInfo }: SurveyEditorProps) {
  const editableFields = survey.fields.map((field) => ({
    id: field.id,
    key: field.key,
    type: field.type,
    label: field.label,
    helperText: field.helperText,
    placeholder: field.placeholder,
    required: field.required,
    allowOther: field.allowOther,
    allowNA: field.allowNA,
    validation: field.validation,
    options: field.options.map(({ label, value }) => ({ label, value })),
  }));

  return (
    <Tabs defaultValue="settings">
      <TabsList>
        <TabsTrigger value="settings">Settings</TabsTrigger>
        <TabsTrigger value="fields">Fields</TabsTrigger>
        <TabsTrigger value="card">Card</TabsTrigger>
        <TabsTrigger value="preview">Preview</TabsTrigger>
        <TabsTrigger value="publish">Publish</TabsTrigger>
      </TabsList>

      <TabsContent value="settings" className="pt-4">
        <SurveySettingsForm
          surveyId={survey.id}
          initialValues={{
            title: survey.title,
            introText: survey.introText,
            deadlineText: survey.deadlineText ?? "",
            contactName: survey.contactName ?? "",
            contactEmail: survey.contactEmail ?? "",
            closingMessage: survey.closingMessage,
            termsText: survey.termsText,
          }}
        />
      </TabsContent>

      <TabsContent value="fields" className="pt-4">
        <SurveyFieldsPanel surveyId={survey.id} fields={editableFields} />
      </TabsContent>

      <TabsContent value="card" className="pt-4">
        <SurveyCardMappingForm
          surveyId={survey.id}
          fields={survey.fields
            .filter((field) => field.type !== "SECTION_HEADING")
            .map(({ key, label, type }) => ({ key, label, type }))}
          initialValues={mappingToSlotValues(survey.cardMapping)}
        />
      </TabsContent>

      <TabsContent value="preview" className="pt-4">
        <SurveyPreview survey={survey} fields={editableFields} />
      </TabsContent>

      <TabsContent value="publish" className="pt-4">
        <SurveyPublishPanel
          surveyId={survey.id}
          status={survey.status}
          info={publishInfo}
        />
      </TabsContent>
    </Tabs>
  );
}
