import crypto from "node:crypto";

export interface ExternalWorksheet {
  id: string;
  source: "external";
  externalId: string;
  title: string;
  stage: string;
  grade: string;
  subject: string;
  semester: string;
  fileUrl: string;
  downloadUrl?: string;
  status: "PUBLISHED" | "HIDDEN" | "ARCHIVED";
  createdAt: string;
  views: number;
  downloads: number;
}

const EXTERNAL_WORKSHEET_ID_PREFIX = "external-";

export function createExternalKey(id: string): string {
  if (id.startsWith(EXTERNAL_WORKSHEET_ID_PREFIX)) {
    return id.slice(EXTERNAL_WORKSHEET_ID_PREFIX.length);
  }

  return crypto.createHash('sha256').update(id).digest('hex');
}

export function createExternalWorksheetRouteId(externalId: string): string {
  return `${EXTERNAL_WORKSHEET_ID_PREFIX}${createExternalKey(externalId)}`;
}

export async function fetchExternalTaxonomy(): Promise<{
  stages: string[];
  grades: Record<string, string[]>;
  subjects: Record<string, Record<string, string[]>>;
}> {
  try {
    const res = await fetch("https://darkblue-dolphin-717182.hostingersite.com/api.php", {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return { stages: [], grades: {}, subjects: {} };
    const json = await res.json();

    const stagesSet = new Set<string>();
    const gradesMap: Record<string, Set<string>> = {};
    const subjectsMap: Record<string, Record<string, Set<string>>> = {};

    function traverse(node: ApiNode, path: string[]) {
      if (node.type === "folder") {
        if (path.length === 0) {
          stagesSet.add(node.name);
          if (!gradesMap[node.name]) gradesMap[node.name] = new Set();
          if (!subjectsMap[node.name]) subjectsMap[node.name] = {};
        } else if (path.length === 1) {
          const stage = path[0];
          gradesMap[stage]?.add(node.name);
          if (!subjectsMap[stage]) subjectsMap[stage] = {};
          if (!subjectsMap[stage][node.name]) subjectsMap[stage][node.name] = new Set();
        } else if (path.length === 2) {
          const stage = path[0];
          const grade = path[1];
          if (subjectsMap[stage]?.[grade]) {
            subjectsMap[stage][grade].add(node.name);
          }
        }
        if (node.children) {
          node.children.forEach(child => traverse(child, [...path, node.name]));
        }
      }
    }

    if (json.data && Array.isArray(json.data)) {
      json.data.forEach((n: ApiNode) => traverse(n, []));
    }

    return {
      stages: Array.from(stagesSet),
      grades: Object.fromEntries(
        Object.entries(gradesMap).map(([k, v]) => [k, Array.from(v)])
      ),
      subjects: Object.fromEntries(
        Object.entries(subjectsMap).map(([stage, gradeMap]) => [
          stage,
          Object.fromEntries(
            Object.entries(gradeMap).map(([grade, subjectSet]) => [grade, Array.from(subjectSet)])
          )
        ])
      ),
    };
  } catch {
    return { stages: [], grades: {}, subjects: {} };
  }
}

interface ApiNode {
  type: string;
  name: string;
  url?: string;
  children?: ApiNode[];
}

export async function fetchExternalWorksheets(): Promise<ExternalWorksheet[]> {
  try {
    const res = await fetch("https://darkblue-dolphin-717182.hostingersite.com/api.php", {
      next: { revalidate: 0 },
    });
    
    if (!res.ok) {
      console.error("Failed to fetch from external API");
      return [];
    }

    const json = await res.json();
    const papers: ExternalWorksheet[] = [];

    function traverse(node: ApiNode, path: string[]) {
      if (node.type === "file" && node.url) {
        const stageRaw = path[0] || "غير محدد";
        const gradeRaw = path[1] || "غير محدد";
        const subjectRaw = path[2] || "عام";
        
        const stage = stageRaw.replace("المرحله", "المرحلة");
        const grade = gradeRaw;
        const subject = subjectRaw;

        let semester = "الفصل الدراسي الأول";
        if (node.name.includes("ف2") || node.name.includes("ثاني")) {
            semester = "الفصل الدراسي الثاني";
        }

        const externalId = Buffer.from(node.url).toString("base64url");
        const id = createExternalWorksheetRouteId(externalId);

        papers.push({
          id,
          source: "external",
          externalId,
          title: node.name.replace(".pdf", ""),
          stage,
          grade,
          subject,
          semester,
          fileUrl: node.url,
          downloadUrl: `/api/worksheets/${id}/download`,
          status: "PUBLISHED", // Default mock status
          createdAt: new Date().toISOString(), // Mock created date
          views: 0,
          downloads: 0,
        });
      } else if (node.type === "folder" && node.children) {
        node.children.forEach(child => {
          traverse(child, [...path, node.name]);
        });
      }
    }

    if (json.data && Array.isArray(json.data)) {
      json.data.forEach((n: ApiNode) => traverse(n, []));
    }

    try {
      const { prisma } = await import("@/lib/db");
      const stats = await prisma.externalWorksheetStats.findMany();
      const statsMap = new Map(stats.map(s => [s.externalKey, s]));
      
      for (const p of papers) {
        const key = createExternalKey(p.externalId);
        const s = statsMap.get(key);
        if (s) {
          p.views = s.views;
          p.downloads = s.downloads;
          if (s.titleOverride) p.title = s.titleOverride;
          if (s.stageOverride) p.stage = s.stageOverride;
          if (s.gradeOverride) p.grade = s.gradeOverride;
          if (s.subjectOverride) p.subject = s.subjectOverride;
          if (s.semesterOverride) p.semester = s.semesterOverride;
          if (s.status) {
            p.status = s.status as "PUBLISHED" | "HIDDEN" | "ARCHIVED";
          }
        }
      }
    } catch (e) {
      console.error("Failed to fetch stats for external worksheets:", e);
    }
    
    return papers;
  } catch (error) {
    console.error("Error fetching external worksheets:", error);
    return [];
  }
}

export async function getExternalWorksheetById(id: string): Promise<ExternalWorksheet | null> {
  const papers = await fetchExternalWorksheets();
  return papers.find(p => p.id === id || p.externalId === id) || null;
}

export async function updateExternalWorksheet(id: string, data: Partial<ExternalWorksheet>): Promise<void> {
  const { prisma } = await import("@/lib/db");
  const key = createExternalKey(id);
  const worksheet = await getExternalWorksheetById(id);
  await prisma.externalWorksheetStats.upsert({
    where: { externalKey: key },
    create: {
      externalKey: key,
      externalId: worksheet?.externalId ?? id,
      titleOverride: data.title,
      stageOverride: data.stage,
      gradeOverride: data.grade,
      subjectOverride: data.subject,
      semesterOverride: data.semester,
      ...(data.status && { status: data.status }),
    },
    update: {
      titleOverride: data.title,
      stageOverride: data.stage,
      gradeOverride: data.grade,
      subjectOverride: data.subject,
      semesterOverride: data.semester,
      ...(data.status && { status: data.status }),
    }
  });
}

export async function deleteExternalWorksheet(id: string): Promise<void> {
  const { prisma } = await import("@/lib/db");
  const key = createExternalKey(id);
  const worksheet = await getExternalWorksheetById(id);
  await prisma.externalWorksheetStats.upsert({
    where: { externalKey: key },
    create: { externalKey: key, externalId: worksheet?.externalId ?? id, status: "ARCHIVED" },
    update: { status: "ARCHIVED" }
  });
}

export async function toggleExternalWorksheetStatus(id: string, currentStatus: "PUBLISHED" | "HIDDEN" | "ARCHIVED"): Promise<void> {
  const newStatus = currentStatus === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";
  const { prisma } = await import("@/lib/db");
  const key = createExternalKey(id);
  const worksheet = await getExternalWorksheetById(id);
  await prisma.externalWorksheetStats.upsert({
    where: { externalKey: key },
    create: { externalKey: key, externalId: worksheet?.externalId ?? id, status: newStatus },
    update: { status: newStatus }
  });
}

export async function restoreExternalWorksheet(id: string): Promise<void> {
  const { prisma } = await import("@/lib/db");
  const key = createExternalKey(id);
  const worksheet = await getExternalWorksheetById(id);
  await prisma.externalWorksheetStats.upsert({
    where: { externalKey: key },
    create: { externalKey: key, externalId: worksheet?.externalId ?? id, status: "PUBLISHED" },
    update: { status: "PUBLISHED" }
  });
}

export async function permanentlyDeleteExternalWorksheet(id: string): Promise<void> {
  const { prisma } = await import("@/lib/db");
  const key = createExternalKey(id);
  try {
    await prisma.externalWorksheetStats.delete({
      where: { externalKey: key }
    });
  } catch (error) {
    // If it doesn't exist, ignore
  }
}
