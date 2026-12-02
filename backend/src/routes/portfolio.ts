import { Router } from "express";
import { prisma } from "../server";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "career-profile";
router.get("/public/:slug", async (req, res) => {
  const item = await prisma.publicPortfolio.findFirst({ where: { slug: String(req.params.slug), published: true }, include: { user: { select: { fullName: true, headline: true, location: true } } } });
  if (!item) return res.status(404).json({ message: "Published portfolio not found." });
  res.json({ portfolio: { ...item, user: item.user } });
});
router.get("/me", authenticate, async (req: AuthRequest, res) => {
  const portfolio = await prisma.publicPortfolio.findUnique({ where: { userId: req.user!.id } });
  res.json({ portfolio });
});
router.put("/me", authenticate, async (req: AuthRequest, res) => {
  const { data, published, slug } = req.body || {};
  if (!data || typeof data !== "object" || Array.isArray(data)) return res.status(400).json({ message: "Portfolio details are required." });
  const requestedSlug = slugify(String(slug || req.user!.fullName));
  const conflict = await prisma.publicPortfolio.findFirst({ where: { slug: requestedSlug, NOT: { userId: req.user!.id } } });
  if (conflict) return res.status(409).json({ message: "That portfolio URL is already in use. Choose another URL." });
  const portfolio = await prisma.publicPortfolio.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, slug: requestedSlug, data, published: Boolean(published) }, update: { slug: requestedSlug, data, published: Boolean(published) } });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: published ? "PORTFOLIO_PUBLISHED" : "PORTFOLIO_SAVED", targetId: portfolio.id, details: JSON.stringify({ slug: portfolio.slug }) } });
  res.json({ portfolio });
});
export default router;
