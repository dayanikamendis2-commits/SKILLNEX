import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../server";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authenticate);

const modules = new Set([
  "career-dna","jobs","recruitment","employer","job-match","cv-studio","skill-gap","roadmap",
  "interviews","learning","portfolio","skill-passport","insights","communication",
  "mentors","community","analytics","settings",
  "student-learning-progress","student-career-goals","student-project-showcase","student-mentorship",
  "job-seeker-applications","job-seeker-saved-jobs","job-seeker-interview-calendar","job-seeker-search-tracker",
  "employer-company-profile","employer-job-management","employer-applicant-pipeline","employer-interview-scheduler","employer-recruitment-reports","employer-internship-management","employer-candidate-shortlisting","employer-saved-candidates",
  "mentor-profile","mentor-requests","mentor-availability","mentor-mentees","mentor-knowledge","mentor-discovery","mentor-session-scheduler","mentor-session-history","mentor-reviews",
  "admin-employer-verification","admin-job-moderation","admin-learning-management","admin-community-moderation","admin-ai-monitoring","admin-platform-analytics","admin-audit-logs","admin-notifications-management",
  "common-profile","common-notifications","common-support"
]);
const actions = ["view","create","update","delete"];
const commonModules = ["common-profile","common-notifications","common-support"];
const defaults: Record<string, string[]> = {
  STUDENT: ["career-dna","jobs","job-match","cv-studio","skill-gap","roadmap","interviews","learning","portfolio","skill-passport","insights","communication","mentors","community","analytics","settings","student-learning-progress","student-career-goals","student-project-showcase","student-mentorship",...commonModules],
  JOB_SEEKER: ["jobs","recruitment","job-match","cv-studio","skill-gap","roadmap","interviews","learning","portfolio","skill-passport","insights","communication","mentors","analytics","settings","job-seeker-applications","job-seeker-saved-jobs","job-seeker-interview-calendar","job-seeker-search-tracker",...commonModules],
  EMPLOYER: ["jobs","recruitment","employer","analytics","community","settings","employer-company-profile","employer-job-management","employer-applicant-pipeline","employer-interview-scheduler","employer-recruitment-reports","employer-internship-management","employer-candidate-shortlisting","employer-saved-candidates",...commonModules],
  MENTOR: ["interviews","mentors","portfolio","community","analytics","settings","mentor-profile","mentor-requests","mentor-availability","mentor-mentees","mentor-knowledge","mentor-discovery","mentor-session-scheduler","mentor-session-history","mentor-reviews",...commonModules],
  ADMIN: [...modules]
};
async function allowed(role: string, module: string, action: string) {
  if (role === "ADMIN") return true;
  const override = await prisma.rolePermission.findUnique({
    where: { role_module_action: { role: role as any, module, action } }
  });
  if (override) return override.enabled;
  return (defaults[role] || []).includes(module) && (action === "view" || action === "create" || action === "update" || action === "delete");
}
async function audit(actorId: string, action: string, targetId: string, module: string) {
  await prisma.auditLog.create({ data: { actorId, action, targetId, details: JSON.stringify({ module }) } });
}
router.get("/:module", async (req: AuthRequest, res) => {
  const module = String(req.params.module);
  if (!modules.has(module)) return res.status(404).json({ message: "Workspace module not found." });
  if (!await allowed(req.user!.role, module, "view")) return res.status(403).json({ message: "You do not have permission to view this module." });
  const records = await prisma.workspaceRecord.findMany({ where: { userId: req.user!.id, module }, orderBy: { updatedAt: "desc" } });
  res.json({ records });
});
router.post("/:module", async (req: AuthRequest, res) => {
  const module = String(req.params.module);
  if (!modules.has(module)) return res.status(404).json({ message: "Workspace module not found." });
  if (!await allowed(req.user!.role, module, "create")) return res.status(403).json({ message: "You do not have permission to create records here." });
  if (!req.body.data || typeof req.body.data !== "object" || Array.isArray(req.body.data)) return res.status(400).json({ message: "A record object is required." });
  const data = req.body.data as Prisma.InputJsonValue;
  const record = await prisma.workspaceRecord.create({ data: { userId: req.user!.id, module, data } });
  await audit(req.user!.id, "WORKSPACE_CREATE", record.id, module);
  res.status(201).json({ record });
});
router.put("/:module/:id", async (req: AuthRequest, res) => {
  const module = String(req.params.module);
  if (!modules.has(module)) return res.status(404).json({ message: "Workspace module not found." });
  if (!await allowed(req.user!.role, module, "update")) return res.status(403).json({ message: "You do not have permission to update records here." });
  const existing = await prisma.workspaceRecord.findFirst({ where: { id: String(req.params.id), userId: req.user!.id, module } });
  if (!existing) return res.status(404).json({ message: "Record not found." });
  if (!req.body.data || typeof req.body.data !== "object" || Array.isArray(req.body.data)) return res.status(400).json({ message: "A record object is required." });
  const record = await prisma.workspaceRecord.update({ where: { id: existing.id }, data: { data: req.body.data as Prisma.InputJsonValue } });
  await audit(req.user!.id, "WORKSPACE_UPDATE", record.id, module);
  res.json({ record });
});
router.delete("/:module/:id", async (req: AuthRequest, res) => {
  const module = String(req.params.module);
  if (!modules.has(module)) return res.status(404).json({ message: "Workspace module not found." });
  if (!await allowed(req.user!.role, module, "delete")) return res.status(403).json({ message: "You do not have permission to delete records here." });
  const existing = await prisma.workspaceRecord.findFirst({ where: { id: String(req.params.id), userId: req.user!.id, module } });
  if (!existing) return res.status(404).json({ message: "Record not found." });
  await prisma.workspaceRecord.delete({ where: { id: existing.id } });
  await audit(req.user!.id, "WORKSPACE_DELETE", existing.id, module);
  res.json({ success: true });
});
export default router;
