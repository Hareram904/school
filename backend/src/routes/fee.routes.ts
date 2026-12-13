import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, feeStructureSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

router.get(
  "/",
  authenticate,
  cacheResponse({ prefix: "fees", ttlSeconds: 180 }),
  async (req, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const classId = req.query.classId ? String(req.query.classId) : undefined;
      const items = await prisma.feeStructure.findMany({
        where: {
          ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
          ...(classId ? { classId } : {}),
        },
        include: {
          schoolClass: {
            select: { id: true, name: true, code: true, section: { select: { name: true } } },
          },
          academicYear: { select: { id: true, bsYearLabel: true, label: true } },
        },
        orderBy: [{ createdAt: "desc" }],
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await prisma.feeStructure.findUnique({
      where: { id: req.params.id },
      include: {
        schoolClass: { include: { section: true } },
        academicYear: true,
      },
    });
    if (!item) throw new AppError("Fee record not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(feeStructureSchema),
  async (req, res, next) => {
    try {
      const created = await prisma.feeStructure.create({
        data: {
          name: req.body.name,
          category: req.body.category,
          classId: req.body.classId,
          academicYearId: req.body.academicYearId || null,
          amount: req.body.amount,
          recurring: req.body.recurring,
        },
        include: {
          schoolClass: { select: { id: true, name: true, code: true } },
          academicYear: { select: { id: true, bsYearLabel: true } },
        },
      });
      invalidateCachePrefix("fees");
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
  validateBody(feeStructureSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.feeStructure.update({
        where: { id: req.params.id },
        data: {
          name: req.body.name,
          category: req.body.category,
          classId: req.body.classId,
          academicYearId: req.body.academicYearId || null,
          amount: req.body.amount,
          recurring: req.body.recurring,
        },
        include: {
          schoolClass: { select: { id: true, name: true, code: true } },
          academicYear: { select: { id: true, bsYearLabel: true } },
        },
      });
      invalidateCachePrefix("fees");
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
      const updated = await prisma.feeStructure.update({
        where: { id: req.params.id },
        data: {
          isBlocked: req.body.isBlocked,
          blockedReason: req.body.isBlocked ? req.body.reason || null : null,
        },
      });
      invalidateCachePrefix("fees");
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
      await prisma.feeStructure.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("fees");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, message: "Fee record deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
