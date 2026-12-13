import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, classSectionSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

router.get(
  "/",
  authenticate,
  cacheResponse({ prefix: "sections", ttlSeconds: 180 }),
  async (req, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const items = await prisma.classSection.findMany({
        where: search
          ? { name: { contains: search, mode: "insensitive" } }
          : undefined,
        include: {
          _count: { select: { classes: true, students: true } },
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
    const item = await prisma.classSection.findUnique({
      where: { id: req.params.id },
      include: {
        classes: { select: { id: true, name: true, code: true } },
        _count: { select: { students: true } },
      },
    });
    if (!item) throw new AppError("Section not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(classSectionSchema),
  async (req, res, next) => {
    try {
      const created = await prisma.classSection.create({
        data: {
          name: req.body.name,
          description: req.body.description || null,
        },
      });
      invalidateCachePrefix("sections");
      invalidateCachePrefix("dropdowns");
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
  validateBody(classSectionSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.classSection.update({
        where: { id: req.params.id },
        data: {
          name: req.body.name,
          description: req.body.description || null,
        },
      });
      invalidateCachePrefix("sections");
      invalidateCachePrefix("dropdowns");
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
      const updated = await prisma.classSection.update({
        where: { id: req.params.id },
        data: {
          isBlocked: req.body.isBlocked,
          blockedReason: req.body.isBlocked ? req.body.reason || null : null,
        },
      });
      invalidateCachePrefix("sections");
      invalidateCachePrefix("dropdowns");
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
      await prisma.classSection.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("sections");
      invalidateCachePrefix("dropdowns");
      res.json({ success: true, message: "Class section deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
