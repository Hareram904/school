import { Router } from "express";
import { UserRole } from "@prisma/client";
import { authenticate, AuthenticatedRequest } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, studentSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

router.get(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN", "TEACHER"),
  cacheResponse({ prefix: "students", ttlSeconds: 120 }),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const classId = req.query.classId ? String(req.query.classId) : undefined;
      const items = await prisma.student.findMany({
        where: {
          ...(search
            ? {
                OR: [
                  { fullName: { contains: search, mode: "insensitive" } },
                  { studentCode: { contains: search, mode: "insensitive" } },
                  { parentName: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
          ...(classId ? { classId } : {}),
        },
        include: {
          schoolClass: { select: { id: true, name: true, code: true } },
          section: { select: { id: true, name: true } },
          user: { select: { id: true, email: true } },
        },
        orderBy: [{ schoolClass: { name: "asc" } }, { rollNo: "asc" }],
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:id", authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const item = await prisma.student.findUnique({
      where: { id: String(req.params.id) },
      include: {
        schoolClass: { include: { section: true, classTeacher: true } },
        section: true,
        user: { select: { id: true, email: true, isBlocked: true } },
      },
    });
    if (!item) throw new AppError("Student not found", 404);

    if (
      req.user?.activeRole === "STUDENT" &&
      req.user.studentId !== item.id
    ) {
      throw new AppError("You can only view your own student profile", 403);
    }

    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(studentSchema),
  async (req, res, next) => {
    try {
      const { loginEmail, ...data } = req.body;

      const created = await prisma.$transaction(async (tx) => {
        let userId: string | null = null;
        if (loginEmail) {
          const email = loginEmail.toLowerCase();
          const user = await tx.user.upsert({
            where: { email },
            update: { fullName: data.fullName },
            create: { email, fullName: data.fullName },
          });
          await tx.userRoleAssignment.upsert({
            where: { userId_role: { userId: user.id, role: UserRole.STUDENT } },
            update: {},
            create: { userId: user.id, role: UserRole.STUDENT, isDefault: true },
          });
          userId = user.id;
        }

        return tx.student.create({
          data: {
            studentCode: data.studentCode,
            rollNo: data.rollNo,
            fullName: data.fullName,
            classId: data.classId,
            sectionId: data.sectionId,
            address: data.address,
            parentName: data.parentName,
            parentRelation: data.parentRelation,
            parentContact: data.parentContact,
            photoUrl: data.photoUrl || null,
            dobCertificateUrl: data.dobCertificateUrl || null,
            userId,
          },
          include: {
            schoolClass: { select: { id: true, name: true, code: true } },
            section: { select: { id: true, name: true } },
            user: { select: { id: true, email: true } },
          },
        });
      });

      invalidateCachePrefix("students");
      invalidateCachePrefix("classes");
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
  validateBody(studentSchema),
  async (req, res, next) => {
    try {
      const { loginEmail, ...data } = req.body;

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.student.findUnique({ where: { id: req.params.id } });
        if (!existing) throw new AppError("Student not found", 404);

        let userId = existing.userId;
        if (loginEmail) {
          const email = loginEmail.toLowerCase();
          const user = await tx.user.upsert({
            where: { email },
            update: { fullName: data.fullName },
            create: { email, fullName: data.fullName },
          });
          await tx.userRoleAssignment.upsert({
            where: { userId_role: { userId: user.id, role: UserRole.STUDENT } },
            update: {},
            create: { userId: user.id, role: UserRole.STUDENT, isDefault: true },
          });
          userId = user.id;
        }

        return tx.student.update({
          where: { id: req.params.id },
          data: {
            studentCode: data.studentCode,
            rollNo: data.rollNo,
            fullName: data.fullName,
            classId: data.classId,
            sectionId: data.sectionId,
            address: data.address,
            parentName: data.parentName,
            parentRelation: data.parentRelation,
            parentContact: data.parentContact,
            photoUrl: data.photoUrl || null,
            dobCertificateUrl: data.dobCertificateUrl || null,
            userId,
          },
          include: {
            schoolClass: { select: { id: true, name: true, code: true } },
            section: { select: { id: true, name: true } },
            user: { select: { id: true, email: true } },
          },
        });
      });

      invalidateCachePrefix("students");
      invalidateCachePrefix("classes");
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
        const student = await tx.student.update({
          where: { id: req.params.id },
          data: {
            isBlocked,
            blockedReason: isBlocked ? reason || null : null,
          },
        });
        if (student.userId) {
          await tx.user.update({
            where: { id: student.userId },
            data: { isBlocked, blockedReason: isBlocked ? reason || null : null },
          });
        }
        return student;
      });

      invalidateCachePrefix("students");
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
      await prisma.student.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("students");
      invalidateCachePrefix("classes");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, message: "Student deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
