import { Router } from "express";
import { prisma } from "../server";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authenticate);
const seekerRoles = ["STUDENT", "JOB_SEEKER"];
const employerRoles = ["EMPLOYER", "ADMIN"];

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const allowedUploadTypes = new Set(["application/pdf", "image/png", "image/jpeg", "application/zip", "application/x-zip-compressed"]);
function validateUploads(value: unknown): string | null {
  if (value == null) return null;
  if (!Array.isArray(value)) return "Uploads must be provided as a file list.";
  if (value.length > 3) return "You can attach up to 3 files per upload.";
  for (const file of value) {
    if (!file || typeof file.name !== "string" || typeof file.data !== "string" || typeof file.type !== "string") return "An uploaded file is invalid.";
    if (!allowedUploadTypes.has(file.type)) return "Only PDF, PNG, JPEG and ZIP files are allowed.";
    const match = file.data.match(/^data:[^;]+;base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return `The file ${file.name} is not a valid upload.`;
    const raw = Buffer.from(match[1], "base64");
    if (raw.length > MAX_UPLOAD_BYTES) return `${file.name} exceeds the 5 MB file limit.`;
    const signature = raw.subarray(0, 8).toString("hex").toLowerCase();
    const validSignature = file.type === "application/pdf" ? raw.subarray(0, 5).toString() === "%PDF-"
      : file.type === "image/png" ? signature === "89504e470d0a1a0a"
      : file.type === "image/jpeg" ? signature.startsWith("ffd8ff")
      : signature.startsWith("504b0304") || signature.startsWith("504b0506") || signature.startsWith("504b0708");
    if (!validSignature) return `${file.name} content does not match its selected file type.`;
  }
  return null;
}
function safeUrl(value: unknown): string | null {
  if (!value || typeof value !== "string") return null;
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.toString() : null; } catch { return null; }
}

router.get("/", async (req: AuthRequest, res) => {
  const q = String(req.query.q || "").trim();
  const location = String(req.query.location || "").trim();
  const mode = String(req.query.mode || "").trim();
  const type = String(req.query.type || "").trim();
  const skills = String(req.query.skills || "").split(",").map((x: string) => x.trim().toLowerCase()).filter(Boolean);
  const experienceLevel = String(req.query.experienceLevel || "").trim();
  const educationLevel = String(req.query.educationLevel || "").trim();
  const category = String(req.query.category || "").trim();
  const salaryMin = req.query.salaryMin !== undefined ? Number(req.query.salaryMin) : undefined;
  const salaryMax = req.query.salaryMax !== undefined ? Number(req.query.salaryMax) : undefined;
  const jobs = await prisma.job.findMany({ where: { status: "PUBLISHED", ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { companyName: { contains: q, mode: "insensitive" as const } }, { skills: { hasSome: [q] } }] } : {}), ...(location ? { location: { contains: location, mode: "insensitive" as const } } : {}), ...(mode ? { workMode: mode } : {}), ...(type ? { employmentType: type } : {}), ...(experienceLevel ? { experienceLevel } : {}), ...(educationLevel ? { educationLevel } : {}), ...(category ? { category: { contains: category, mode: "insensitive" as const } } : {}), ...(salaryMin !== undefined && Number.isFinite(salaryMin) ? { salaryMax: { gte: salaryMin } } : {}), ...(salaryMax !== undefined && Number.isFinite(salaryMax) ? { salaryMin: { lte: salaryMax } } : {}) }, include: { employer: { select: { fullName: true, avatarUrl: true } }, _count: { select: { applications: true } } }, orderBy: { createdAt: "desc" } });
  const saved = await prisma.savedJob.findMany({ where: { userId: req.user!.id }, select: { jobId: true } });
  const savedIds = new Set(saved.map((x: { jobId: string }) => x.jobId));
  res.json({ jobs: jobs.map((j: any) => { const { attachments, ...summary } = j; return { ...summary, saved: savedIds.has(j.id), matchScore: skills.length ? Math.round(skills.filter((s: string) => j.skills.some((k: string) => k.toLowerCase() === s)).length / skills.length * 100) : null }; }) });
});

router.post("/", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Only employer accounts can publish jobs." });
  const b = req.body;
  if (!b.title?.trim() || !b.companyName?.trim() || !b.description?.trim()) return res.status(400).json({ message: "Job title, company and description are required." });
  const minSalary = b.salaryMin === "" || b.salaryMin == null ? null : Number(b.salaryMin);
  const maxSalary = b.salaryMax === "" || b.salaryMax == null ? null : Number(b.salaryMax);
  if ((minSalary !== null && (!Number.isFinite(minSalary) || minSalary < 0)) || (maxSalary !== null && (!Number.isFinite(maxSalary) || maxSalary < 0)) || (minSalary !== null && maxSalary !== null && minSalary > maxSalary)) return res.status(400).json({ message: "Enter a valid salary range; minimum salary cannot exceed maximum salary." });
  if (b.applicationDeadline && !Number.isFinite(new Date(b.applicationDeadline).getTime())) return res.status(400).json({ message: "Enter a valid application deadline." });
  const uploadError = validateUploads(b.attachments); if (uploadError) return res.status(400).json({ message: uploadError });
  for (const key of ["facebookUrl", "websiteUrl", "linkedinUrl", "whatsappUrl"]) if (b[key] && !safeUrl(b[key])) return res.status(400).json({ message: `Enter a valid https:// link for ${key}.` });
  const resourceLinks = Array.isArray(b.resourceLinks) ? b.resourceLinks.slice(0, 10).map((item: any) => ({ label: String(item.label || "Advertisement link").slice(0, 80), url: safeUrl(item.url) })).filter((item: any) => item.url) : [];
  if (Array.isArray(b.resourceLinks) && resourceLinks.length !== b.resourceLinks.length) return res.status(400).json({ message: "Every advertisement resource link must be a valid http or https URL." });
  const job = await prisma.job.create({ data: { employerId: req.user!.id, title: String(b.title).trim(), companyName: String(b.companyName).trim(), category: b.category ? String(b.category).trim().slice(0,100) : null, experienceLevel: b.experienceLevel ? String(b.experienceLevel).trim().slice(0,80) : null, educationLevel: b.educationLevel ? String(b.educationLevel).trim().slice(0,100) : null, vacancyCount: Math.min(1000, Math.max(1, Number(b.vacancyCount) || 1)), internshipDuration: b.internshipDuration ? String(b.internshipDuration).trim().slice(0,80) : null, allowance: b.allowance ? Math.max(0, Number(b.allowance) || 0) : null, location: b.location || null, workMode: b.workMode || "On-site", employmentType: b.employmentType || "Full-time", salaryMin: minSalary, salaryMax: maxSalary, currency: b.currency || "LKR", description: String(b.description), responsibilities: b.responsibilities || null, requirements: b.requirements || null, attachments: b.attachments || undefined, resourceLinks: resourceLinks.length ? resourceLinks : undefined, whatsappUrl: safeUrl(b.whatsappUrl), facebookUrl: safeUrl(b.facebookUrl), websiteUrl: safeUrl(b.websiteUrl), linkedinUrl: safeUrl(b.linkedinUrl), skills: Array.isArray(b.skills) ? b.skills.map(String).slice(0, 40) : [], applicationDeadline: b.applicationDeadline ? new Date(b.applicationDeadline) : null, status: b.publish ? "PUBLISHED" : "DRAFT" } });
  res.status(201).json({ job });
});

router.get("/mine", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Employer access required." });
  const jobs = await prisma.job.findMany({ where: { employerId: req.user!.id }, include: { _count: { select: { applications: true } } }, orderBy: { createdAt: "desc" } });
  res.json({ jobs: jobs.map((j: any) => { const { attachments, ...summary } = j; return summary; }) });
});

router.get("/application-profile", async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, fullName: true, email: true, headline: true, location: true, bio: true, avatarUrl: true } });
  const cv = await prisma.workspaceRecord.findFirst({ where: { userId: req.user!.id, module: "cv-studio", data: { path: ["kind"], equals: "cv-profile" } }, orderBy: { updatedAt: "desc" } });
  const profile = (cv?.data as any)?.profile || {};
  const portfolio = await prisma.publicPortfolio.findUnique({ where: { userId: req.user!.id }, select: { slug: true, published: true } });
  res.json({ user, profile, portfolio });
});

router.get("/alerts", async (req: AuthRequest, res) => { const alerts = await prisma.jobAlert.findMany({ where:{userId:req.user!.id}, orderBy:{createdAt:"desc"} }); res.json({alerts}); });

router.get("/:id", async (req: AuthRequest, res) => {
  const job = await prisma.job.findUnique({ where: { id: String(req.params.id) }, include: { employer: { select: { fullName: true, headline: true, avatarUrl: true } }, _count: { select: { applications: true } } } });
  if (!job || (job.status !== "PUBLISHED" && job.employerId !== req.user!.id && req.user!.role !== "ADMIN")) return res.status(404).json({ message: "Job advertisement not found." });
  const existing = await prisma.jobApplication.findUnique({ where: { jobId_applicantId: { jobId: job.id, applicantId: req.user!.id } }, select: { id: true, status: true } });
  res.json({ job, application: existing });
});

router.patch("/:id", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Employer access required." });
  const existing = await prisma.job.findFirst({ where: { id: String(req.params.id), employerId: req.user!.id } });
  if (!existing) return res.status(404).json({ message: "Job post not found." });
  const b = req.body || {};
  if (!b.title?.trim() || !b.companyName?.trim() || !b.description?.trim()) return res.status(400).json({ message: "Job title, company and description are required." });
  const minSalary = b.salaryMin === "" || b.salaryMin == null ? null : Number(b.salaryMin);
  const maxSalary = b.salaryMax === "" || b.salaryMax == null ? null : Number(b.salaryMax);
  if ((minSalary !== null && (!Number.isFinite(minSalary) || minSalary < 0)) || (maxSalary !== null && (!Number.isFinite(maxSalary) || maxSalary < 0)) || (minSalary !== null && maxSalary !== null && minSalary > maxSalary)) return res.status(400).json({ message: "Enter a valid salary range; minimum salary cannot exceed maximum salary." });
  if (b.applicationDeadline && !Number.isFinite(new Date(b.applicationDeadline).getTime())) return res.status(400).json({ message: "Enter a valid application deadline." });
  const uploadError = validateUploads(b.attachments); if (uploadError) return res.status(400).json({ message: uploadError });
  for (const key of ["facebookUrl", "websiteUrl", "linkedinUrl", "whatsappUrl"]) if (b[key] && !safeUrl(b[key])) return res.status(400).json({ message: `Enter a valid https:// link for ${key}.` });
  const resourceLinks = Array.isArray(b.resourceLinks) ? b.resourceLinks.slice(0, 10).map((item: any) => ({ label: String(item.label || "Advertisement link").slice(0, 80), url: safeUrl(item.url) })).filter((item: any) => item.url) : [];
  if (Array.isArray(b.resourceLinks) && resourceLinks.length !== b.resourceLinks.length) return res.status(400).json({ message: "Every advertisement resource link must be a valid http or https URL." });
  const job = await prisma.job.update({ where: { id: existing.id }, data: { title: String(b.title).trim(), companyName: String(b.companyName).trim(), category: b.category ? String(b.category).trim().slice(0,100) : null, experienceLevel: b.experienceLevel ? String(b.experienceLevel).trim().slice(0,80) : null, educationLevel: b.educationLevel ? String(b.educationLevel).trim().slice(0,100) : null, vacancyCount: Math.min(1000, Math.max(1, Number(b.vacancyCount) || 1)), internshipDuration: b.internshipDuration ? String(b.internshipDuration).trim().slice(0,80) : null, allowance: b.allowance ? Math.max(0, Number(b.allowance) || 0) : null, location: b.location || null, workMode: b.workMode || "On-site", employmentType: b.employmentType || "Full-time", salaryMin: minSalary, salaryMax: maxSalary, description: String(b.description), responsibilities: b.responsibilities || null, requirements: b.requirements || null, attachments: b.attachments || undefined, resourceLinks: resourceLinks, whatsappUrl: safeUrl(b.whatsappUrl), facebookUrl: safeUrl(b.facebookUrl), websiteUrl: safeUrl(b.websiteUrl), linkedinUrl: safeUrl(b.linkedinUrl), skills: Array.isArray(b.skills) ? b.skills.map(String).slice(0, 40) : [], applicationDeadline: b.applicationDeadline ? new Date(b.applicationDeadline) : null, status: b.publish ? "PUBLISHED" : "DRAFT" } });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: "JOB_UPDATED", targetId: job.id, details: JSON.stringify({ status: job.status }) } });
  res.json({ job });
});

router.patch("/:id/status", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Employer access required." });
  const allowed = ["DRAFT", "PUBLISHED", "PAUSED", "CLOSED"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid job status." });
  const existing = await prisma.job.findFirst({ where: { id: String(req.params.id), employerId: req.user!.id } });
  if (!existing) return res.status(404).json({ message: "Job post not found." });
  const job = await prisma.job.update({ where: { id: existing.id }, data: { status: req.body.status } });
  res.json({ job });
});

router.get("/applications/mine", async (req: AuthRequest, res) => {
  const applications = await prisma.jobApplication.findMany({ where: { applicantId: req.user!.id }, include: { job: { select: { id: true, title: true, companyName: true, location: true, workMode: true, employmentType: true, applicationDeadline: true, status: true, employer: { select: { fullName: true } } } } }, orderBy: { appliedAt: "desc" } });
  res.json({ applications });
});
router.get("/applications/inbox", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Employer access required." });
  const applications = await prisma.jobApplication.findMany({ where: { job: { employerId: req.user!.id } }, include: { applicant: { select: { id: true, fullName: true, email: true, headline: true, location: true } }, job: { select: { id: true, title: true, companyName: true, location: true, workMode: true, employmentType: true } } }, orderBy: { appliedAt: "desc" } });
  res.json({ applications });
});
router.post("/:id/apply", async (req: AuthRequest, res) => {
  if (!seekerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Student or Job Seeker accounts can apply to jobs." });
  const job = await prisma.job.findUnique({ where: { id: String(req.params.id) } });
  if (!job || job.status !== "PUBLISHED") return res.status(404).json({ message: "This job is no longer available." });
  if (job.applicationDeadline && job.applicationDeadline < new Date()) return res.status(400).json({ message: "The application deadline has passed." });
  const uploadError = validateUploads(req.body.attachments); if (uploadError) return res.status(400).json({ message: uploadError });
  const cvUrl = safeUrl(req.body.cvUrl); const portfolioUrl = safeUrl(req.body.portfolioUrl);
  if (req.body.cvUrl && !cvUrl) return res.status(400).json({ message: "CV link must be a valid http or https URL." });
  if (req.body.portfolioUrl && !portfolioUrl) return res.status(400).json({ message: "Portfolio link must be a valid http or https URL." });
  try { const application = await prisma.jobApplication.create({ data: { jobId: job.id, applicantId: req.user!.id, coverLetter: req.body.coverLetter || null, cvUrl, portfolioUrl, attachments: req.body.attachments || undefined, profileSnapshot: req.body.profileSnapshot || undefined } }); res.status(201).json({ application }); }
  catch { res.status(409).json({ message: "You have already applied for this job." }); }
});
router.post("/:id/save", async (req: AuthRequest, res) => {
  const existing = await prisma.savedJob.findUnique({ where: { userId_jobId: { userId: req.user!.id, jobId: String(req.params.id) } } });
  if (existing) { await prisma.savedJob.delete({ where: { id: existing.id } }); return res.json({ saved: false }); }
  await prisma.savedJob.create({ data: { userId: req.user!.id, jobId: String(req.params.id) } }); res.json({ saved: true });
});
router.get("/saved/list", async (req: AuthRequest, res) => { const saved = await prisma.savedJob.findMany({ where: { userId: req.user!.id }, include: { job: true }, orderBy: { createdAt: "desc" } }); res.json({ jobs: saved.map((s: any) => { const { attachments, ...summary } = s.job; return summary; }) }); });
router.patch("/applications/:id/status", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Employer access required." });
  const allowed = ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "REJECTED", "OFFER"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid application status." });
  const app = await prisma.jobApplication.findFirst({ where: { id: String(req.params.id), job: { employerId: req.user!.id } } });
  if (!app) return res.status(404).json({ message: "Application not found." });
  const updated = await prisma.jobApplication.update({ where: { id: app.id }, data: { status: req.body.status } }); res.json({ application: updated });
});
router.post("/applications/:id/interviews", async (req: AuthRequest, res) => {
  if (!employerRoles.includes(req.user!.role)) return res.status(403).json({ message: "Employer access required." });
  const app = await prisma.jobApplication.findFirst({ where: { id: String(req.params.id), job: { employerId: req.user!.id } } });
  if (!app) return res.status(404).json({ message: "Application not found." });
  const scheduledAt = new Date(req.body.scheduledAt); if (!Number.isFinite(scheduledAt.getTime()) || scheduledAt <= new Date()) return res.status(400).json({ message: "Choose a future interview date and time." });
  const interview = await prisma.interview.create({ data: { applicationId: app.id, candidateId: app.applicantId, employerId: req.user!.id, scheduledAt, durationMins: Math.min(180, Math.max(15, Number(req.body.durationMins) || 30)), meetingUrl: req.body.meetingUrl || null, notes: req.body.notes || null } });
  await prisma.jobApplication.update({ where: { id: app.id }, data: { status: "INTERVIEW" } }); res.status(201).json({ interview });
});

router.post("/alerts", async (req: AuthRequest, res) => { const alert = await prisma.jobAlert.create({ data:{userId:req.user!.id,keywords:req.body.keywords||null,location:req.body.location||null,workMode:req.body.workMode||null} }); res.status(201).json({alert}); });
router.get("/interviews/mine", async (req: AuthRequest, res) => { const interviews = await prisma.interview.findMany({ where:{ OR:[{candidateId:req.user!.id},{employerId:req.user!.id}] }, include:{ application:{include:{job:true,applicant:{select:{fullName:true,email:true}}}} }, orderBy:{scheduledAt:"asc"} }); res.json({interviews}); });

router.post("/ats/analyze", async (req: AuthRequest, res) => {
  const { jobId, cvText } = req.body;
  if (!cvText || String(cvText).length < 30) return res.status(400).json({ message: "Paste CV text (at least 30 characters) to run the ATS review." });
  const job = await prisma.job.findUnique({ where: { id: String(jobId || "") } }); if (!job) return res.status(404).json({ message: "Job not found." });
  const text = String(cvText).toLowerCase(); const matched = job.skills.filter((skill: string) => text.includes(skill.toLowerCase())); const missing = job.skills.filter((skill: string) => !text.includes(skill.toLowerCase()));
  const score = job.skills.length ? Math.round(matched.length / job.skills.length * 100) : null;
  res.json({ score, matchedSkills: matched, missingSkills: missing, suggestions: [!text.includes("experience") ? "Add a clear experience or project section." : null, !text.includes("education") ? "Include your education and qualifications." : null, missing.length ? `Highlight relevant evidence for: ${missing.join(", ")}.` : null].filter(Boolean), disclaimer: "This is a keyword-based ATS pre-screening aid, not a real AI decision or guarantee of selection." });
});
export default router;
