import { Router } from "express";
import { AcademicYearStatus } from "@prisma/client";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { academicYearSchema, blockToggleSchema } from "../validators/schemas";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

// GET /api/v1/academic-years
router.get(
  "/",
  authenticate,
  cacheResponse({ prefix: "academic-years", ttlSeconds: 180 }),
  async (req, res, next) => {
    try {
      const search = String(req.query.search || "").trim();
      const status = req.query.status as AcademicYearStatus | undefined;
      const includeBlocked = req.query.includeBlocked !== "false";

      const items = await prisma.academicYear.findMany({
        where: {
          ...(search
            ? {
                OR: [
                  { label: { contains: search, mode: "insensitive" } },
                  { bsYearLabel: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
          ...(status ? { status } : {}),
          ...(!includeBlocked ? { isBlocked: false } : {}),
        },
        orderBy: [{ startDate: "desc" }],
      });

      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/academic-years/:id
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const item = await prisma.academicYear.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { fees: true } } },
    });
    if (!item) throw new AppError("Academic year not found", 404);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/academic-years
router.post(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(academicYearSchema),
  async (req, res, next) => {
    try {
      const { replaceCurrentActive, ...data } = req.body;

      const created = await prisma.$transaction(async (tx) => {
        if (data.status === "ACTIVE") {
          const existingActive = await tx.academicYear.findFirst({
            where: { status: "ACTIVE" },
          });
          if (existingActive) {
            if (!replaceCurrentActive) {
              throw new AppError(
                `Academic year "${existingActive.bsYearLabel}" is already Running/Active. Two academic years cannot be active at the same time.`,
                409
              );
            }
            await tx.academicYear.update({
              where: { id: existingActive.id },
              data: { status: "COMPLETED" },
            });
          }
        }

        return tx.academicYear.create({
          data: {
            label: data.label,
            bsYearLabel: data.bsYearLabel,
            bsStartDate: data.bsStartDate,
            bsEndDate: data.bsEndDate,
            startDate: data.startDate,
            endDate: data.endDate,
            status: data.status,
          },
        });
      });

      invalidateCachePrefix("academic-years");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/v1/academic-years/:id
router.put(
  "/:id",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(academicYearSchema),
  async (req, res, next) => {
    try {
      const { replaceCurrentActive, ...data } = req.body;
      const targetId = req.params.id;

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.academicYear.findUnique({ where: { id: targetId } });
        if (!existing) throw new AppError("Academic year not found", 404);

        if (data.status === "ACTIVE") {
          if (existing.isBlocked) {
            throw new AppError("Unblock this academic year before activating it.", 400);
          }
          const otherActive = await tx.academicYear.findFirst({
            where: { status: "ACTIVE", id: { not: targetId } },
          });
          if (otherActive) {
            if (!replaceCurrentActive) {
              throw new AppError(
                `Academic year "${otherActive.bsYearLabel}" is already Running/Active. Two academic years cannot be active at the same time.`,
                409
              );
            }
            await tx.academicYear.update({
              where: { id: otherActive.id },
              data: { status: "COMPLETED" },
            });
          }
        }

        return tx.academicYear.update({
          where: { id: targetId },
          data: {
            label: data.label,
            bsYearLabel: data.bsYearLabel,
            bsStartDate: data.bsStartDate,
            bsEndDate: data.bsEndDate,
            startDate: data.startDate,
            endDate: data.endDate,
            status: data.status,
          },
        });
      });

      invalidateCachePrefix("academic-years");
      invalidateCachePrefix("dropdowns");
      invalidateCachePrefix("dashboard");
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/academic-years/:id/block
router.patch(
  "/:id/block",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(blockToggleSchema),
  async (req, res, next) => {
    try {
      const { isBlocked, reason } = req.body;
      const existing = await prisma.academicYear.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new AppError("Academic year not found", 404);

      if (isBlocked && existing.status === "ACTIVE") {
        throw new AppError("Cannot block the currently Active academic year. Complete or switch it first.", 400);
      }

      const updated = await prisma.academicYear.update({
        where: { id: req.params.id },
        data: {
          isBlocked,
          blockedReason: isBlocked ? reason || null : null,
        },
      });

      invalidateCachePrefix("academic-years");
      invalidateCachePrefix("dropdowns");
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/academic-years/:id
router.delete(
  "/:id",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  async (req, res, next) => {
    try {
      const existing = await prisma.academicYear.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new AppError("Academic year not found", 404);
      if (existing.status === "ACTIVE") {
        throw new AppError("Cannot delete the currently Active academic year.", 400);
      }

      await prisma.academicYear.delete({ where: { id: req.params.id } });
      invalidateCachePrefix("academic-years");
      invalidateCachePrefix("dropdowns");
      res.json({ success: true, message: "Academic year deleted" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
