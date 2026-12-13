import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { uploadSignSchema } from "../validators/schemas";
import { getSupabaseAdmin } from "../lib/supabase";
import { AppError } from "../middleware/error.middleware";

const router = Router();

// POST /api/v1/uploads/sign — Issue signed upload URL for Supabase Storage
router.post(
  "/sign",
  authenticate,
  requireRole("SCHOOL_ADMIN"),
  validateBody(uploadSignSchema),
  async (req, res, next) => {
    try {
      const { bucket, fileName } = req.body;
      const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const objectPath = `${Date.now()}-${sanitized}`;
      const supabase = getSupabaseAdmin();

      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUploadUrl(objectPath);

      if (error || !data) {
        throw new AppError(error?.message || "Failed to create signed upload URL", 500);
      }

      const publicUrlData =
        bucket === "school-assets"
          ? supabase.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl
          : null;

      res.json({
        success: true,
        data: {
          bucket,
          path: objectPath,
          signedUrl: data.signedUrl,
          token: data.token,
          publicUrl: publicUrlData,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/uploads/view-url — Generate temporary signed read URL for private documents
const viewUrlSchema = z.object({
  bucket: z.enum(["student-documents", "teacher-documents"]),
  path: z.string().trim().min(1),
});

router.post(
  "/view-url",
  authenticate,
  validateBody(viewUrlSchema),
  async (req, res, next) => {
    try {
      const { bucket, path } = req.body;
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, 3600);

      if (error || !data) {
        throw new AppError(error?.message || "Failed to generate signed URL", 500);
      }

      res.json({ success: true, data: { signedUrl: data.signedUrl } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
