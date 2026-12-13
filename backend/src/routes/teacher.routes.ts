import { Router } from "express";
import { UserRole } from "@prisma/client";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, teacherSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

router.get(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN", "TEACHER"),
  cacheResponse({ prefix: "teachers", ttlSeconds: 120 }),
  async (req, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const items = await prisma.teacher.findMany({
        where: search
          ? {
              OR: [
                { fullName: { contains: search, mode: "insensitive" } },
                { teacherCode: { contains: search, mode: "insensitive" } },
                { contact: { contains: search, mode: "insensitive" } },
              ],
            }
          : undefined,
        include: {
          subjects: {
            include: { subject: { select: { id: true, name: true, code: true } } },
          },
          assignedClasses: {
            select: { id: true, name: true, code: true, section: { select: { name: true } } },
          },
          user: { select: { id: true, email: true } },
        },
        orderBy: { fullName: "asc" },
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await prisma.teacher.findUnique({
      where: { id: req.params.id },
      include: {
        subjects: { include: { subject: true } },
        assignedClasses: { include: { section: true } },
        user: { select: { id: true, email: true, isBlocked: true } },
      },
    });
    if (!item) throw new AppError("Teacher not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(teacherSchema),
  async (req, res, next) => {
    try {
      const { subjectIds, ...data } = req.body;

      const created = await prisma.$transaction(async (tx) => {
        let userId: string | null = null;
        if (data.email) {
          const email = data.email.toLowerCase();
          const user = await tx.user.upsert({
            where: { email },
            update: { fullName: data.fullName },
            create: { email, fullName: data.fullName },
          });
          await tx.userRoleAssignment.upsert({
            where: { userId_role: { userId: user.id, role: UserRole.TEACHER } },
            update: {},
            create: { userId: user.id, role: UserRole.TEACHER, isDefault: true },
          });
          userId = user.id;
        }

        return tx.teacher.create({
          data: {
            teacherCode: data.teacherCode,
            fullName: data.fullName,
            address: data.address,
            contact: data.contact,
            email: data.email || null,
            documentType: data.documentType,
            documentUrl: data.documentUrl || null,
            userId,
            subjects: {
              create: subjectIds.map((subjectId: string) => ({ subjectId })),
            },
          },
          include: {
            subjects: { include: { subject: { select: { id: true, name: true, code: true } } } },
          },
        });
      });

      invalidateCachePrefix("teachers");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  "/:id",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(teacherSchema),
  async (req, res, next) => {
    try {
      const { subjectIds, ...data } = req.body;

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.teacher.findUnique({ where: { id: req.params.id } });
        if (!existing) throw new AppError("Teacher not found", 404);

        let userId = existing.userId;
        if (data.email) {
          const email = data.email.toLowerCase();
          const user = await tx.user.upsert({
            where: { email },
            update: { fullName: data.fullName },
            create: { email, fullName: data.fullName },
          });
          await tx.userRoleAssignment.upsert({
            where: { userId_role: { userId: user.id, role: UserRole.TEACHER } },
            update: {},
            create: { userId: user.id, role: UserRole.TEACHER, isDefault: true },
          });
          userId = user.id;
        }

        await tx.teacherSubject.deleteMany({ where: { teacherId: req.params.id } });

        return tx.teacher.update({
          where: { id: req.params.id },
          data: {
            teacherCode: data.teacherCode,
            fullName: data.fullName,
            address: data.address,
            contact: data.contact,
            email: data.email || null,
            documentType: data.documentType,
            documentUrl: data.documentUrl || null,
            userId,
            subjects: {
              create: subjectIds.map((subjectId: string) => ({ subjectId })),
            },
          },
          include: {
            subjects: { include: { subject: { select: { id: true, name: true, code: true } } } },
          },
        });
      });

      invalidateCachePrefix("teachers");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  "/:id/block",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(blockToggleSchema),
  async (req, res, next) => {
    try {
      const { isBlocked, reason } = req.body;
      const updated = await prisma.$transaction(async (tx) => {
        const teacher = await tx.teacher.update({
          where: { id: req.params.id },
          data: {
            isBlocked,
            blockedReason: isBlocked ? reason || null : null,
          },
        });
        if (teacher.userId) {
          await tx.user.update({
            where: { id: teacher.userId },
            data: { isBlocked, blockedReason: isBlocked ? reason || null : null },
          });
        }
        return teacher;
      });

      invalidateCachePrefix("teachers");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  "/:id",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  async (req, res, next) => {
    try {
      await prisma.teacher.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("teachers");
      invalidateCachePrefix("classes");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, message: "Teacher deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
