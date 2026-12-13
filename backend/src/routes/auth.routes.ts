import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, AuthenticatedRequest } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { AppError } from "../middleware/error.middleware";
import { prisma } from "../lib/prisma";

const router = Router();

const selectRoleSchema = z.object({
  role: z.enum(["SCHOOL_ADMIN", "TEACHER", "STUDENT"]),
});

// GET /api/v1/auth/me
router.get("/me", authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.user!;
    const school = await prisma.schoolSetting.findUnique({
      where: { id: "default" },
      select: { name: true, logoUrl: true, currencySymbol: true, timezone: true, clockFormat: true },
    });

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        roles: user.roles,
        activeRole: user.activeRole,
        teacherId: user.teacherId,
        studentId: user.studentId,
        school,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/select-role
router.post(
  "/select-role",
  authenticate,
  validateBody(selectRoleSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = req.user!;
      const chosenRole = req.body.role as UserRole;

      if (!user.roles.includes(chosenRole)) {
        throw new AppError(
          `You do not have permission to access the '${chosenRole}' portal.`,
          403
        );
      }

      res.json({
        success: true,
        data: {
          activeRole: chosenRole,
          redirectTo:
            chosenRole === "SCHOOL_ADMIN"
              ? "/dashboard/admin"
              : chosenRole === "TEACHER"
              ? "/dashboard/teacher"
              : "/dashboard/student",
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
