import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, subjectSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

router.get(
  "/",
  authenticate,
  cacheResponse({ prefix: "subjects", ttlSeconds: 180 }),
  async (req, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const items = await prisma.subject.findMany({
        where: search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
                { publication: { contains: search, mode: "insensitive" } },
              ],
            }
          : undefined,
        include: {
          classes: {
            include: {
              schoolClass: {
                select: { id: true, name: true, code: true, section: { select: { name: true } } },
              },
            },
          },
          _count: { select: { teachers: true } },
        },
        orderBy: { name: "asc" },
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await prisma.subject.findUnique({
      where: { id: req.params.id },
      include: {
        classes: { include: { schoolClass: { include: { section: true } } } },
        teachers: { include: { teacher: { select: { id: true, fullName: true, teacherCode: true } } } },
      },
    });
    if (!item) throw new AppError("Subject not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(subjectSchema),
  async (req, res, next) => {
    try {
      const { classIds, ...data } = req.body;
      const created = await prisma.subject.create({
        data: {
          name: data.name,
          code: data.code,
          publication: data.publication,
          subjectType: data.subjectType,
          classes: {
            create: classIds.map((classId: string) => ({ classId })),
          },
        },
        include: {
          classes: { include: { schoolClass: { select: { id: true, name: true, code: true } } } },
        },
      });

      invalidateCachePrefix("subjects");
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
  validateBody(subjectSchema),
  async (req, res, next) => {
    try {
      const { classIds, ...data } = req.body;
      const updated = await prisma.$transaction(async (tx) => {
        await tx.classSubject.deleteMany({ where: { subjectId: req.params.id } });
        return tx.subject.update({
          where: { id: req.params.id },
          data: {
            name: data.name,
            code: data.code,
            publication: data.publication,
            subjectType: data.subjectType,
            classes: {
              create: classIds.map((classId: string) => ({ classId })),
            },
          },
          include: {
            classes: { include: { schoolClass: { select: { id: true, name: true, code: true } } } },
          },
        });
      });

      invalidateCachePrefix("subjects");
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
      const updated = await prisma.subject.update({
        where: { id: req.params.id },
        data: {
          isBlocked: req.body.isBlocked,
          blockedReason: req.body.isBlocked ? req.body.reason || null : null,
        },
      });
      invalidateCachePrefix("subjects");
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
      await prisma.subject.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("subjects");
      invalidateCachePrefix("classes");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, message: "Subject deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
