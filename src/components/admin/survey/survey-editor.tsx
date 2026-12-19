"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SurveyForEditor } from "@/features/survey/survey-queries";
import { SurveyFieldsPanel } from "./survey-fields-panel";
import { SurveySettingsForm } from "./survey-settings-form";

export function SurveyEditor({ survey }: { survey: SurveyForEditor }) {
  return (
    <Tabs defaultValue="settings">
      <TabsList>
        <TabsTrigger value="settings">Settings</TabsTrigger>
        <TabsTrigger value="fields">Fields</TabsTrigger>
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
        <SurveyFieldsPanel
          surveyId={survey.id}
          fields={survey.fields.map((field) => ({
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
            options: field.options.map(({ label, value }) => ({
              label,
              value,
            })),
          }))}
        />
      </TabsContent>
    </Tabs>
  );
}
