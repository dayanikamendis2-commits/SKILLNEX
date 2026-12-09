import { Router, Response, NextFunction } from "express";
import { prisma } from "../server";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();
const portfolioRoles = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!["STUDENT", "JOB_SEEKER", "MENTOR"].includes(req.user?.role || "")) return res.status(403).json({ message: "Portfolio Builder is not available for this account role." });
  next();
};
const isSafeWebUrl = (value: unknown) => {
  if (value == null || value === "") return true;
  if (typeof value !== "string") return false;
  try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:"; } catch { return false; }
};
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "career-profile";
router.get("/public/:slug", async (req, res) => {
  const item = await prisma.publicPortfolio.findFirst({ where: { slug: String(req.params.slug), published: true }, include: { user: { select: { fullName: true, headline: true, location: true } } } });
  if (!item) return res.status(404).json({ message: "Published portfolio not found." });
  const viewed = await prisma.publicPortfolio.update({ where: { id: item.id }, data: { views: { increment: 1 } } });
  res.json({ portfolio: { ...viewed, user: item.user } });
});
router.get("/me", authenticate, portfolioRoles, async (req: AuthRequest, res) => {
  const portfolio = await prisma.publicPortfolio.findUnique({ where: { userId: req.user!.id } });
  res.json({ portfolio });
});
router.put("/me", authenticate, portfolioRoles, async (req: AuthRequest, res) => {
  const { data, published, slug } = req.body || {};
  if (!data || typeof data !== "object" || Array.isArray(data)) return res.status(400).json({ message: "Portfolio details are required." });
  if (JSON.stringify(data).length > 1_000_000) return res.status(413).json({ message: "Portfolio content is too large. Please reduce the content size." });
  if (Array.isArray((data as any).projects) && (data as any).projects.length > 30) return res.status(400).json({ message: "A portfolio can contain up to 30 featured projects." });
  const profileUrls = ["website", "github", "linkedin", "profileImageUrl"];
  if (profileUrls.some(key => !isSafeWebUrl((data as any)[key]))) return res.status(400).json({ message: "Profile links and image URLs must use http or https." });
  if (Array.isArray((data as any).projects) && (data as any).projects.some((project: any) => ["imageUrl", "githubUrl", "liveUrl", "link"].some(key => !isSafeWebUrl(project?.[key])))) return res.status(400).json({ message: "Project links and image URLs must use http or https." });
  const requestedSlug = slugify(String(slug || req.user!.fullName || "career-profile"));
  const conflict = await prisma.publicPortfolio.findFirst({ where: { slug: requestedSlug, NOT: { userId: req.user!.id } } });
  if (conflict) return res.status(409).json({ message: "That portfolio URL is already in use. Choose another URL." });
  const portfolio = await prisma.publicPortfolio.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, slug: requestedSlug, data, published: Boolean(published) }, update: { slug: requestedSlug, data, published: Boolean(published) } });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: published ? "PORTFOLIO_PUBLISHED" : "PORTFOLIO_SAVED", targetId: portfolio.id, details: JSON.stringify({ slug: portfolio.slug }) } });
  res.json({ portfolio });
});
export default router;
