import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, schoolClassSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

router.get(
  "/",
  authenticate,
  cacheResponse({ prefix: "classes", ttlSeconds: 180 }),
  async (req, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const items = await prisma.schoolClass.findMany({
        where: search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
              ],
            }
          : undefined,
        include: {
          section: { select: { id: true, name: true } },
          classTeacher: { select: { id: true, fullName: true, teacherCode: true } },
          classMonitor: { select: { id: true, fullName: true, studentCode: true, rollNo: true } },
          subjects: { include: { subject: { select: { id: true, name: true, code: true } } } },
          _count: { select: { students: true, fees: true } },
        },
        orderBy: [{ name: "asc" }, { code: "asc" }],
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await prisma.schoolClass.findUnique({
      where: { id: req.params.id },
      include: {
        section: true,
        classTeacher: true,
        classMonitor: true,
        subjects: { include: { subject: true } },
        fees: true,
        students: {
          select: { id: true, fullName: true, studentCode: true, rollNo: true, isBlocked: true },
          orderBy: { rollNo: "asc" },
        },
      },
    });
    if (!item) throw new AppError("Class not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(schoolClassSchema),
  async (req, res, next) => {
    try {
      const created = await prisma.schoolClass.create({
        data: {
          name: req.body.name,
          code: req.body.code,
          sectionId: req.body.sectionId,
          capacity: req.body.capacity,
          classTeacherId: req.body.classTeacherId || null,
          classMonitorId: req.body.classMonitorId || null,
        },
        include: {
          section: { select: { id: true, name: true } },
          classTeacher: { select: { id: true, fullName: true } },
          classMonitor: { select: { id: true, fullName: true } },
        },
      });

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
  validateBody(schoolClassSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.schoolClass.update({
        where: { id: req.params.id },
        data: {
          name: req.body.name,
          code: req.body.code,
          sectionId: req.body.sectionId,
          capacity: req.body.capacity,
          classTeacherId: req.body.classTeacherId || null,
          classMonitorId: req.body.classMonitorId || null,
        },
        include: {
          section: { select: { id: true, name: true } },
          classTeacher: { select: { id: true, fullName: true } },
          classMonitor: { select: { id: true, fullName: true } },
        },
      });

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
      const updated = await prisma.schoolClass.update({
        where: { id: req.params.id },
        data: {
          isBlocked: req.body.isBlocked,
          blockedReason: req.body.isBlocked ? req.body.reason || null : null,
        },
      });
      invalidateCachePrefix("classes");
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
      await prisma.schoolClass.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("classes");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, message: "Class deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
