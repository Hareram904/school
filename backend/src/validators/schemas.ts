import { z } from "zod";

// Nepal mobile validation: 10 digits starting with 98 or 97 (or landline like 01-4781234)
export const nepalMobileSchema = z
  .string()
  .trim()
  .regex(/^(\+977\s?)?(98|97)\d{8}$/, "Must be a valid +977 10-digit mobile number (starts with 98 or 97)");

export const nepalTelephoneSchema = z
  .string()
  .trim()
  .regex(/^(\+977\s?)?0\d{1,2}-?\d{6,7}$/, "Must be a valid Nepal telephone number (e.g. 01-4781234)");

export const blockToggleSchema = z.object({
  isBlocked: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

// School Settings
const emailEntrySchema = z.object({
  label: z.string().trim().min(1),
  value: z.string().trim().email("Invalid email address"),
  isPrimary: z.boolean().default(false),
});

const phoneEntrySchema = z
  .object({
    type: z.enum(["MOBILE", "TELEPHONE"]),
    countryCode: z.string().trim().default("+977"),
    number: z.string().trim().min(7),
    label: z.string().trim().min(1),
  })
  .superRefine((val, ctx) => {
    if (val.type === "MOBILE" && !/^(98|97)\d{8}$/.test(val.number)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["number"],
        message: "Mobile number must be 10 digits starting with 98 or 97",
      });
    }
    if (val.type === "TELEPHONE" && !/^0\d{1,2}-?\d{6,7}$/.test(val.number)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["number"],
        message: "Telephone must match area code format (e.g. 01-4781234)",
      });
    }
  });

const whatsappEntrySchema = z.object({
  label: z.string().trim().min(1),
  countryCode: z.string().trim().default("+977"),
  number: z
    .string()
    .trim()
    .regex(/^(98|97)\d{8}$/, "WhatsApp number must be 10 digits starting with 98 or 97"),
});

export const schoolSettingSchema = z.object({
  name: z.string().trim().min(2, "School name is required").max(160),
  regNo: z.string().trim().min(2, "Registration number is required").max(80),
  province: z.string().trim().min(2, "Province is required"),
  district: z.string().trim().min(2, "District is required"),
  localLevelType: z.string().trim().min(2, "Local level type is required"),
  localLevelName: z.string().trim().min(2, "Local level name is required"),
  wardNo: z.coerce.number().int().min(1).max(35),
  streetAddress: z.string().trim().min(2, "City / Town / Street is required"),
  googleMapsUrl: z.string().trim().url("Must be a valid Google Maps URL").optional().or(z.literal("")),
  emails: z.array(emailEntrySchema).min(1, "At least one email is required"),
  phones: z.array(phoneEntrySchema).min(1, "At least one phone number is required"),
  whatsapps: z.array(whatsappEntrySchema).default([]),
  clockFormat: z.enum(["12h", "24h"]).default("12h"),
  timezone: z.string().trim().default("Asia/Kathmandu"),
  currencyCode: z.string().trim().default("NPR"),
  currencySymbol: z.string().trim().default("Rs."),
  logoUrl: z.string().trim().optional().nullable(),
  signatureUrl: z.string().trim().optional().nullable(),
});

// Academic Year (BS + AD)
export const academicYearSchema = z
  .object({
    label: z.string().trim().min(2, "Year label is required").max(30),
    bsYearLabel: z.string().trim().min(2, "BS Year label is required").max(30),
    bsStartDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "BS Start Date must be YYYY-MM-DD"),
    bsEndDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "BS End Date must be YYYY-MM-DD"),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    status: z.enum(["DRAFT", "ACTIVE", "COMPLETED"]).default("DRAFT"),
    replaceCurrentActive: z.boolean().optional(),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

// Class Section
export const classSectionSchema = z.object({
  name: z.string().trim().min(1, "Section name is required").max(40),
  description: z.string().trim().max(200).optional().nullable(),
});

// Class
export const schoolClassSchema = z.object({
  name: z.string().trim().min(1, "Class name is required").max(60),
  code: z.string().trim().min(1, "Class code is required").max(30),
  sectionId: z.string().trim().min(1, "Section is required"),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1").max(500),
  classTeacherId: z.string().trim().optional().nullable(),
  classMonitorId: z.string().trim().optional().nullable(),
});

// Subject
export const subjectSchema = z.object({
  name: z.string().trim().min(1, "Subject name is required").max(100),
  code: z.string().trim().min(1, "Subject code is required").max(30),
  publication: z.string().trim().min(1, "Publication is required").max(100),
  subjectType: z.string().trim().min(1).default("Compulsory"),
  classIds: z.array(z.string().trim()).default([]),
});

// Fee Structure (Class Fee)
export const feeStructureSchema = z.object({
  name: z.string().trim().min(1, "Fee name is required").max(100),
  category: z.string().trim().min(1).default("Tuition"),
  classId: z.string().trim().min(1, "Class is required"),
  academicYearId: z.string().trim().optional().nullable(),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  recurring: z.enum(["WEEKLY", "MONTHLY", "YEARLY", "ONE_TIME"]),
});

// Student
export const studentSchema = z.object({
  studentCode: z.string().trim().min(2, "Student ID is required").max(40),
  rollNo: z.coerce.number().int().min(1, "Roll number must be >= 1"),
  fullName: z.string().trim().min(2, "Student name is required").max(120),
  classId: z.string().trim().min(1, "Class is required"),
  sectionId: z.string().trim().min(1, "Section is required"),
  address: z.string().trim().min(2, "Address is required").max(250),
  parentName: z.string().trim().min(2, "Parent / Guardian name is required").max(120),
  parentRelation: z.string().trim().min(1).default("Father"),
  parentContact: nepalMobileSchema,
  photoUrl: z.string().trim().optional().nullable(),
  dobCertificateUrl: z.string().trim().optional().nullable(),
  loginEmail: z.string().trim().email().optional().or(z.literal("")),
});

// Teacher
export const teacherSchema = z.object({
  teacherCode: z.string().trim().min(2, "Teacher ID is required").max(40),
  fullName: z.string().trim().min(2, "Teacher name is required").max(120),
  address: z.string().trim().min(2, "Address is required").max(250),
  contact: nepalMobileSchema,
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  documentType: z.string().trim().min(1).default("Citizenship"),
  documentUrl: z.string().trim().optional().nullable(),
  subjectIds: z.array(z.string().trim()).default([]),
});

// Custom Dropdown Option
export const customOptionSchema = z.object({
  category: z.string().trim().min(2).max(60),
  label: z.string().trim().min(1, "Label is required").max(100),
  value: z.string().trim().min(1, "Value is required").max(100),
  sortOrder: z.coerce.number().int().default(0),
});

// Signed Upload Request
export const uploadSignSchema = z.object({
  bucket: z.enum(["school-assets", "student-documents", "teacher-documents"]),
  fileName: z.string().trim().min(1),
  contentType: z.enum(["image/png", "image/jpeg", "image/webp", "application/pdf"]),
  fileSizeBytes: z.number().int().positive().max(5 * 1024 * 1024),
});
