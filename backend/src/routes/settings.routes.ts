import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { cacheResponse } from "../middleware/cache.middleware";
import { schoolSettingSchema } from "../validators/schemas";
import { prisma } from "../lib/prisma";
import { invalidateCachePrefix } from "../lib/cache";

const router = Router();

// GET /api/v1/settings (Public-safe school branding/info or authenticated)
router.get(
  "/",
  cacheResponse({ prefix: "settings", ttlSeconds: 300 }),
  async (_req, res, next) => {
    try {
      const settings = await prisma.schoolSetting.findUnique({
        where: { id: "default" },
      });
      res.json({ success: true, data: settings });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/v1/settings (Create or Update singleton School Setting)
router.put(
  "/",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(schoolSettingSchema),
  async (req, res, next) => {
    try {
      const body = req.body;
      const updated = await prisma.schoolSetting.upsert({
        where: { id: "default" },
        update: {
          name: body.name,
          regNo: body.regNo,
          province: body.province,
          district: body.district,
          localLevelType: body.localLevelType,
          localLevelName: body.localLevelName,
          wardNo: body.wardNo,
          streetAddress: body.streetAddress,
          googleMapsUrl: body.googleMapsUrl || null,
          emails: body.emails,
          phones: body.phones,
          whatsapps: body.whatsapps,
          clockFormat: body.clockFormat,
          timezone: body.timezone,
          currencyCode: body.currencyCode,
          currencySymbol: body.currencySymbol,
          logoUrl: body.logoUrl ?? null,
          signatureUrl: body.signatureUrl ?? null,
        },
        create: {
          id: "default",
          name: body.name,
          regNo: body.regNo,
          province: body.province,
          district: body.district,
          localLevelType: body.localLevelType,
          localLevelName: body.localLevelName,
          wardNo: body.wardNo,
          streetAddress: body.streetAddress,
          googleMapsUrl: body.googleMapsUrl || null,
          emails: body.emails,
          phones: body.phones,
          whatsapps: body.whatsapps,
          clockFormat: body.clockFormat,
          timezone: body.timezone,
          currencyCode: body.currencyCode,
          currencySymbol: body.currencySymbol,
          logoUrl: body.logoUrl ?? null,
          signatureUrl: body.signatureUrl ?? null,
        },
      });

      invalidateCachePrefix("settings");
      res.json({ success: true, data: updated, message: "School settings saved successfully" });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
