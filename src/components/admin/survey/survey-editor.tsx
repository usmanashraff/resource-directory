"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SurveyForEditor } from "@/features/survey/survey-queries";
import { SurveySettingsForm } from "./survey-settings-form";

export function SurveyEditor({ survey }: { survey: SurveyForEditor }) {
  return (
    <Tabs defaultValue="settings">
      <TabsList>
        <TabsTrigger value="settings">Settings</TabsTrigger>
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
    </Tabs>
  );
}
