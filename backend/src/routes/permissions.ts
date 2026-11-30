import { Router } from "express";
import { prisma } from "../server";
import { authenticate, AuthRequest, adminOnly } from "../middleware/auth";
const router = Router();
router.use(authenticate, adminOnly);
const roles = ["STUDENT","JOB_SEEKER","EMPLOYER","MENTOR","ADMIN"];
const modules = ["career-dna","jobs","recruitment","job-match","cv-studio","skill-gap","roadmap","interviews","learning","portfolio","skill-passport","insights","communication","mentors","community","analytics","settings"];
const actions = ["view","create","update","delete"];
router.get("/", async (_req, res) => {
  const permissions = await prisma.rolePermission.findMany({ orderBy: [{role:"asc"},{module:"asc"},{action:"asc"}] });
  res.json({ roles, modules, actions, permissions });
});
router.put("/", async (req: AuthRequest, res) => {
  const { role, module, action, enabled } = req.body;
  if (!roles.includes(role) || !modules.includes(module) || !actions.includes(action) || typeof enabled !== "boolean")
    return res.status(400).json({ message: "Invalid permission definition." });
  if (role === "ADMIN" && !enabled) return res.status(400).json({ message: "Administrator access cannot be disabled." });
  const permission = await prisma.rolePermission.upsert({
    where: { role_module_action: { role, module, action } },
    create: { role, module, action, enabled },
    update: { enabled }
  });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: "PERMISSION_UPDATED", targetId: permission.id, details: JSON.stringify({role,module,action,enabled}) } });
  res.json({ permission });
});
export default router;
