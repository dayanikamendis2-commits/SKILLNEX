import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../db";

export interface AuthRequest extends Request {
  user?: { id: string; role: string; email: string; fullName: string };
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Authentication required." });
  let claims: any;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET || "dev-only-secret");
  } catch {
    return res.status(401).json({ message: "Session expired. Please sign in again." });
  }
  try {
    const user = await prisma.user.findUnique({ where: { id: String(claims.id) }, select: { id: true, email: true, role: true, status: true, fullName: true } });
    if (!user || user.status !== "ACTIVE") return res.status(401).json({ message: "This account is unavailable. Please contact an administrator." });
    // Always trust the current database role/status, not role claims embedded in an older token.
    req.user = { id: user.id, email: user.email, role: user.role, fullName: user.fullName };
    return next();
  } catch (error) {
    console.error("Authentication lookup failed", error);
    return res.status(503).json({ message: "Authentication service is temporarily unavailable." });
  }
}

export function adminOnly(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "ADMIN") return res.status(403).json({ message: "Administrator access required." });
  next();
}
