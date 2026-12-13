import { NextFunction, Response } from "express";
import { UserRole } from "@prisma/client";
import { AuthenticatedRequest } from "./auth.middleware";
import { AppError } from "./error.middleware";

export function requireRole(...allowed: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required", 401));
      return;
    }

    const activeRole = req.user.activeRole;
    if (!activeRole || !allowed.includes(activeRole)) {
      next(
        new AppError(
          `Access denied for role '${activeRole ?? "NONE"}'. Required: ${allowed.join(", ")}`,
          403
        )
      );
      return;
    }

    next();
  };
}
