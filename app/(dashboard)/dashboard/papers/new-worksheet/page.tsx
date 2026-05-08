import { requireAdminSession } from "@/lib/auth-guards";
import { listClassOptions } from "@/lib/classes";
import { fetchExternalTaxonomy } from "@/lib/external-worksheets";
import { createWorksheetAction } from "./actions";
import AddWorksheetForm from "./AddWorksheetForm";
import RouteFeedbackToast from "@/components/layout/RouteFeedbackToast";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewWorksheetPage({ searchParams }: PageProps) {
  await requireAdminSession();

  const [classes, taxonomy, params] = await Promise.all([
    listClassOptions(), // all active classes from إدارة الصفوف
    fetchExternalTaxonomy(), // subjects from external API
    searchParams,
  ]);

  // Collect all unique subject names across all stages/grades
  const subjectSet = new Set<string>();
  for (const gradeMap of Object.values(taxonomy.subjects)) {
    for (const subjectList of Object.values(gradeMap)) {
      for (const s of subjectList) subjectSet.add(s);
    }
  }
  const subjects = Array.from(subjectSet).sort((a, b) => a.localeCompare(b, "ar"));

  return (
    <>
      <RouteFeedbackToast errorMessage={params.error} />
      <AddWorksheetForm
        classes={classes}
        subjects={subjects}
        errorMessage={params.error}
        action={createWorksheetAction}
      />
    </>
  );
}
