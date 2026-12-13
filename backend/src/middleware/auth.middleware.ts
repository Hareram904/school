import { NextFunction, Request, Response } from "express";
import { createClerkClient, verifyToken } from "@clerk/backend";
import { UserRole } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { AppError } from "./error.middleware";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    clerkUserId: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    roles: UserRole[];
    activeRole: UserRole | null;
    teacherId?: string | null;
    studentId?: string | null;
  };
}

const clerkClient = env.clerkSecretKey
  ? createClerkClient({ secretKey: env.clerkSecretKey })
  : null;

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!env.clerkSecretKey) {
      throw new AppError("CLERK_SECRET_KEY is not configured on backend", 500);
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("Missing or invalid Authorization header", 401);
    }

    const token = authHeader.slice(7).trim();
    const verified = await verifyToken(token, {
      secretKey: env.clerkSecretKey,
    });

    const clerkUserId = verified.sub;
    if (!clerkUserId) {
      throw new AppError("Invalid Clerk session token", 401);
    }

    // Look up by clerkUserId first to avoid extra Clerk API calls on every request
    let dbUser = await prisma.user.findUnique({
      where: { clerkUserId },
      include: {
        roles: true,
        teacherProfile: { select: { id: true, isBlocked: true } },
        studentProfile: { select: { id: true, isBlocked: true } },
      },
    });

    if (!dbUser) {
      const client = clerkClient ?? createClerkClient({ secretKey: env.clerkSecretKey });
      const clerkUser = await client.users.getUser(clerkUserId);
      const primaryEmail =
        clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)
          ?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;

      if (!primaryEmail) {
        throw new AppError("No email address associated with Clerk account", 403);
      }

      const email = primaryEmail.toLowerCase();
      dbUser = await prisma.user.findUnique({
        where: { email },
        include: {
          roles: true,
          teacherProfile: { select: { id: true, isBlocked: true } },
          studentProfile: { select: { id: true, isBlocked: true } },
        },
      });

      if (!dbUser) {
        throw new AppError(
          `Account (${email}) is not registered in this school. Contact School Admin to register your email and role.`,
          403
        );
      }

      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: {
          clerkUserId,
          avatarUrl: dbUser.avatarUrl ?? clerkUser.imageUrl ?? null,
        },
        include: {
          roles: true,
          teacherProfile: { select: { id: true, isBlocked: true } },
          studentProfile: { select: { id: true, isBlocked: true } },
        },
      });
    }

    if (dbUser.isBlocked) {
      throw new AppError(
        dbUser.blockedReason
          ? `Account is blocked: ${dbUser.blockedReason}`
          : "Your account has been blocked by the School Admin.",
        403
      );
    }

    const allowedRoles = dbUser.roles.map((r) => r.role);
    if (allowedRoles.length === 0) {
      throw new AppError("No roles are assigned to this account.", 403);
    }

    const requestedRole = req.headers["x-active-role"] as UserRole | undefined;
    let activeRole: UserRole | null = null;

    if (requestedRole) {
      if (!allowedRoles.includes(requestedRole)) {
        throw new AppError(
          `Role '${requestedRole}' is not authorized for your account.`,
          403
        );
      }
      activeRole = requestedRole;
    } else {
      const defaultAssignment = dbUser.roles.find((r) => r.isDefault);
      activeRole = defaultAssignment?.role ?? allowedRoles[0];
    }

    req.user = {
      id: dbUser.id,
      clerkUserId,
      email: dbUser.email,
      fullName: dbUser.fullName,
      avatarUrl: dbUser.avatarUrl,
      roles: allowedRoles,
      activeRole,
      teacherId: dbUser.teacherProfile?.id ?? null,
      studentId: dbUser.studentProfile?.id ?? null,
    };

    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError("Invalid or expired authentication session", 401));
  }
}
