import { Router } from "express";
import { authenticate, AuthenticatedRequest } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { prisma } from "../lib/prisma";

const router = Router();

// GET /api/v1/dashboard/admin
router.get(
  "/admin",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  cacheResponse({ prefix: "dashboard:admin", ttlSeconds: 60 }),
  async (_req, res, next) => {
    try {
      const [
        activeYear,
        totalStudents,
        blockedStudents,
        totalTeachers,
        blockedTeachers,
        totalClasses,
        totalSubjects,
        totalFees,
        recentStudents,
        recentTeachers,
      ] = await Promise.all([
        prisma.academicYear.findFirst({ where: { status: "ACTIVE", isBlocked: false } }),
        prisma.student.count({ where: { isBlocked: false } }),
        prisma.student.count({ where: { isBlocked: true } }),
        prisma.teacher.count({ where: { isBlocked: false } }),
        prisma.teacher.count({ where: { isBlocked: true } }),
        prisma.schoolClass.count({ where: { isBlocked: false } }),
        prisma.subject.count({ where: { isBlocked: false } }),
        prisma.feeStructure.count({ where: { isBlocked: false } }),
        prisma.student.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          include: {
            schoolClass: { select: { name: true, code: true } },
            section: { select: { name: true } },
          },
        }),
        prisma.teacher.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          include: {
            subjects: { include: { subject: { select: { name: true, code: true } } } },
          },
        }),
      ]);

      res.json({
        success: true,
        data: {
          activeAcademicYear: activeYear,
          stats: {
            totalStudents,
            blockedStudents,
            totalTeachers,
            blockedTeachers,
            totalClasses,
            totalSubjects,
            totalFees,
          },
          recentStudents,
          recentTeachers,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/dashboard/teacher
router.get(
  "/teacher",
  authenticate,
  requireRole("TEACHER", "SCHOOL_ADMIN"),
  cacheResponse({ prefix: "dashboard:teacher", ttlSeconds: 60, scopeByUser: true }),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const activeYear = await prisma.academicYear.findFirst({
        where: { status: "ACTIVE", isBlocked: false },
      });

      const teacher = req.user?.teacherId
        ? await prisma.teacher.findUnique({
            where: { id: req.user.teacherId },
            include: {
              subjects: { include: { subject: true } },
              assignedClasses: {
                include: {
                  section: true,
                  _count: { select: { students: true } },
                },
              },
            },
          })
        : null;

      res.json({
        success: true,
        data: {
          activeAcademicYear: activeYear,
          profile: teacher,
          assignedClasses: teacher?.assignedClasses ?? [],
          assignedSubjects: teacher?.subjects.map((s) => s.subject) ?? [],
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/dashboard/student
router.get(
  "/student",
  authenticate,
  requireRole("STUDENT", "SCHOOL_ADMIN"),
  cacheResponse({ prefix: "dashboard:student", ttlSeconds: 60, scopeByUser: true }),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const activeYear = await prisma.academicYear.findFirst({
        where: { status: "ACTIVE", isBlocked: false },
      });

      const student = req.user?.studentId
        ? await prisma.student.findUnique({
            where: { id: req.user.studentId },
            include: {
              section: true,
              schoolClass: {
                include: {
                  section: true,
                  classTeacher: { select: { fullName: true, contact: true } },
                  subjects: { include: { subject: true } },
                  fees: {
                    where: { isBlocked: false },
                    orderBy: { recurring: "asc" },
                  },
                },
              },
            },
          })
        : null;

      res.json({
        success: true,
        data: {
          activeAcademicYear: activeYear,
          profile: student,
          subjects: student?.schoolClass.subjects.map((cs) => cs.subject) ?? [],
          fees: student?.schoolClass.fees ?? [],
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
