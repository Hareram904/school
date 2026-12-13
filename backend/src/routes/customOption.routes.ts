import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { blockToggleSchema, customOptionSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

// GET /api/v1/custom-options/bundle — All active dropdown data for forms in one cached request
router.get(
  "/bundle",
  authenticate,
  cacheResponse({ prefix: "dropdowns", ttlSeconds: 300 }),
  async (_req, res, next) => {
    try {
      const [
        sections,
        classes,
        subjects,
        teachers,
        students,
        academicYears,
        customOptions,
      ] = await Promise.all([
        prisma.classSection.findMany({
          where: { isBlocked: false },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        prisma.schoolClass.findMany({
          where: { isBlocked: false },
          select: {
            id: true,
            name: true,
            code: true,
            sectionId: true,
            section: { select: { id: true, name: true } },
          },
          orderBy: { name: "asc" },
        }),
        prisma.subject.findMany({
          where: { isBlocked: false },
          select: { id: true, name: true, code: true },
          orderBy: { name: "asc" },
        }),
        prisma.teacher.findMany({
          where: { isBlocked: false },
          select: { id: true, fullName: true, teacherCode: true },
          orderBy: { fullName: "asc" },
        }),
        prisma.student.findMany({
          where: { isBlocked: false },
          select: { id: true, fullName: true, studentCode: true, rollNo: true, classId: true },
          orderBy: { rollNo: "asc" },
        }),
        prisma.academicYear.findMany({
          where: { isBlocked: false },
          select: { id: true, label: true, bsYearLabel: true, status: true },
          orderBy: { startDate: "desc" },
        }),
        prisma.customDropdownOption.findMany({
          where: { isBlocked: false },
          orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { label: "asc" }],
        }),
      ]);

      const groupedOptions = customOptions.reduce<Record<string, typeof customOptions>>(
        (acc, opt) => {
          if (!acc[opt.category]) acc[opt.category] = [];
          acc[opt.category].push(opt);
          return acc;
        },
        {}
      );

      res.json({
        success: true,
        data: {
          sections,
          classes,
          subjects,
          teachers,
          students,
          academicYears,
          customOptions: groupedOptions,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/custom-options
router.get(
  "/",
  authenticate,
  cacheResponse({ prefix: "custom-options", ttlSeconds: 300 }),
  async (req, res, next) => {
    try {
      const category = req.query.category ? String(req.query.category) : undefined;
      const items = await prisma.customDropdownOption.findMany({
        where: category ? { category } : undefined,
        orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { label: "asc" }],
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await prisma.customDropdownOption.findUnique({
      where: { id: req.params.id },
    });
    if (!item) throw new AppError("Custom option not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(customOptionSchema),
  async (req, res, next) => {
    try {
      const created = await prisma.customDropdownOption.create({
        data: {
          category: req.body.category.toUpperCase(),
          label: req.body.label,
          value: req.body.value,
          sortOrder: req.body.sortOrder,
        },
      });
      invalidateCachePrefix("custom-options");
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
  validateBody(customOptionSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.customDropdownOption.update({
        where: { id: req.params.id },
        data: {
          category: req.body.category.toUpperCase(),
          label: req.body.label,
          value: req.body.value,
          sortOrder: req.body.sortOrder,
        },
      });
      invalidateCachePrefix("custom-options");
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
      const updated = await prisma.customDropdownOption.update({
        where: { id: req.params.id },
        data: {
          isBlocked: req.body.isBlocked,
          blockedReason: req.body.isBlocked ? req.body.reason || null : null,
        },
      });
      invalidateCachePrefix("custom-options");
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
      const existing = await prisma.customDropdownOption.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) throw new AppError("Option not found", 404);
      if (existing.isSystem) {
        throw new AppError("System default options cannot be deleted. You may block them instead.", 400);
      }

      await prisma.customDropdownOption.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("custom-options");
      invalidateCachePrefix("dropdowns");
      res.json({ success: true, message: "Custom option deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
