import "dotenv/config";
import { PrismaClient, AcademicYearStatus, FeeRecurring, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding School Management System database...");

  // 1. Default School Setting (Nepal localized)
  await prisma.schoolSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "Everest Horizon Academy",
      regNo: "NEP-MOE-2083-0142",
      province: "Bagmati Province",
      district: "Kathmandu",
      localLevelType: "Metropolitan",
      localLevelName: "Kathmandu",
      wardNo: 10,
      streetAddress: "New Baneshwor, Shankhamul Marg",
      googleMapsUrl: "https://maps.google.com/?q=27.6881,85.3358",
      emails: [
        { label: "Primary", value: "info@everesthorizon.edu.np", isPrimary: true },
        { label: "Admissions", value: "admissions@everesthorizon.edu.np", isPrimary: false },
      ],
      phones: [
        { type: "MOBILE", countryCode: "+977", number: "9841000001", label: "Primary" },
        { type: "TELEPHONE", countryCode: "+977", number: "01-4781234", label: "Office" },
      ],
      whatsapps: [
        { label: "Primary", countryCode: "+977", number: "9841000001" },
      ],
      clockFormat: "12h",
      timezone: "Asia/Kathmandu",
      currencyCode: "NPR",
      currencySymbol: "Rs.",
    },
  });

  // 2. Customizable Dropdown Options
  const dropdownOptions = [
    // Local Level Types
    { category: "LOCAL_LEVEL_TYPE", label: "Rural Municipality (Gaupalika)", value: "Rural Municipality", sortOrder: 1, isSystem: true },
    { category: "LOCAL_LEVEL_TYPE", label: "Municipality (Nagarpalika)", value: "Municipality", sortOrder: 2, isSystem: true },
    { category: "LOCAL_LEVEL_TYPE", label: "Sub-Metropolitan", value: "Sub-Metropolitan", sortOrder: 3, isSystem: true },
    { category: "LOCAL_LEVEL_TYPE", label: "Metropolitan", value: "Metropolitan", sortOrder: 4, isSystem: true },

    // Fee Categories
    { category: "FEE_CATEGORY", label: "Tuition Fee", value: "Tuition", sortOrder: 1, isSystem: true },
    { category: "FEE_CATEGORY", label: "Examination Fee", value: "Examination", sortOrder: 2, isSystem: false },
    { category: "FEE_CATEGORY", label: "Admission Fee", value: "Admission", sortOrder: 3, isSystem: false },
    { category: "FEE_CATEGORY", label: "Transportation Fee", value: "Transport", sortOrder: 4, isSystem: false },
    { category: "FEE_CATEGORY", label: "Computer / Lab Fee", value: "Lab", sortOrder: 5, isSystem: false },

    // Subject Types
    { category: "SUBJECT_TYPE", label: "Compulsory", value: "Compulsory", sortOrder: 1, isSystem: true },
    { category: "SUBJECT_TYPE", label: "Optional / Elective", value: "Optional", sortOrder: 2, isSystem: false },
    { category: "SUBJECT_TYPE", label: "Extra Curricular", value: "Extra", sortOrder: 3, isSystem: false },

    // Subject Publications
    { category: "SUBJECT_PUBLICATION", label: "Janak Education Materials", value: "Janak Education", sortOrder: 1, isSystem: false },
    { category: "SUBJECT_PUBLICATION", label: "Asmita Books", value: "Asmita Publication", sortOrder: 2, isSystem: false },
    { category: "SUBJECT_PUBLICATION", label: "Readmore Publication", value: "Readmore Publication", sortOrder: 3, isSystem: false },
    { category: "SUBJECT_PUBLICATION", label: "Sangam Books", value: "Sangam Publication", sortOrder: 4, isSystem: false },

    // Guardian Relations
    { category: "GUARDIAN_RELATION", label: "Father", value: "Father", sortOrder: 1, isSystem: true },
    { category: "GUARDIAN_RELATION", label: "Mother", value: "Mother", sortOrder: 2, isSystem: true },
    { category: "GUARDIAN_RELATION", label: "Guardian", value: "Guardian", sortOrder: 3, isSystem: true },

    // Teacher Document Types
    { category: "TEACHER_DOC_TYPE", label: "Citizenship Certificate", value: "Citizenship", sortOrder: 1, isSystem: true },
    { category: "TEACHER_DOC_TYPE", label: "National ID (NID)", value: "NID", sortOrder: 2, isSystem: true },
    { category: "TEACHER_DOC_TYPE", label: "Teaching License", value: "Teaching License", sortOrder: 3, isSystem: false },
    { category: "TEACHER_DOC_TYPE", label: "Passport", value: "Passport", sortOrder: 4, isSystem: false },

    // Contact Labels
    { category: "CONTACT_LABEL", label: "Primary", value: "Primary", sortOrder: 1, isSystem: true },
    { category: "CONTACT_LABEL", label: "Secondary", value: "Secondary", sortOrder: 2, isSystem: true },
    { category: "CONTACT_LABEL", label: "Admissions", value: "Admissions", sortOrder: 3, isSystem: false },
    { category: "CONTACT_LABEL", label: "Accounts", value: "Accounts", sortOrder: 4, isSystem: false },
  ];

  for (const opt of dropdownOptions) {
    await prisma.customDropdownOption.upsert({
      where: { category_value: { category: opt.category, value: opt.value } },
      update: {},
      create: opt,
    });
  }

  // 3. Academic Years (Only 1 ACTIVE!)
  const completedYear = await prisma.academicYear.upsert({
    where: { label: "2082" },
    update: {},
    create: {
      label: "2082",
      bsYearLabel: "2082 BS",
      bsStartDate: "2082-01-01",
      bsEndDate: "2082-12-30",
      startDate: new Date("2025-04-14T00:00:00.000Z"),
      endDate: new Date("2026-04-13T23:59:59.000Z"),
      status: AcademicYearStatus.COMPLETED,
    },
  });

  const activeYear = await prisma.academicYear.upsert({
    where: { label: "2083" },
    update: {},
    create: {
      label: "2083",
      bsYearLabel: "2083 BS",
      bsStartDate: "2083-01-01",
      bsEndDate: "2083-12-30",
      startDate: new Date("2026-04-14T00:00:00.000Z"),
      endDate: new Date("2027-04-13T23:59:59.000Z"),
      status: AcademicYearStatus.ACTIVE,
    },
  });

  await prisma.academicYear.upsert({
    where: { label: "2084" },
    update: {},
    create: {
      label: "2084",
      bsYearLabel: "2084 BS",
      bsStartDate: "2084-01-01",
      bsEndDate: "2084-12-30",
      startDate: new Date("2027-04-14T00:00:00.000Z"),
      endDate: new Date("2028-04-12T23:59:59.000Z"),
      status: AcademicYearStatus.DRAFT,
    },
  });

  // 4. Class Sections
  const sectionA = await prisma.classSection.upsert({
    where: { name: "A" },
    update: {},
    create: { name: "A", description: "Morning / Alpha Section" },
  });
  const sectionB = await prisma.classSection.upsert({
    where: { name: "B" },
    update: {},
    create: { name: "B", description: "Beta Section" },
  });

  // 5. Subjects
  const math = await prisma.subject.upsert({
    where: { code: "MATH-10" },
    update: {},
    create: {
      name: "Compulsory Mathematics",
      code: "MATH-10",
      publication: "Janak Education",
      subjectType: "Compulsory",
    },
  });
  const science = await prisma.subject.upsert({
    where: { code: "SCI-10" },
    update: {},
    create: {
      name: "Science & Technology",
      code: "SCI-10",
      publication: "Asmita Publication",
      subjectType: "Compulsory",
    },
  });
  const nepali = await prisma.subject.upsert({
    where: { code: "NEP-10" },
    update: {},
    create: {
      name: "Nepali",
      code: "NEP-10",
      publication: "Janak Education",
      subjectType: "Compulsory",
    },
  });

  // 6. Demo & Owner Users (Pre-fixed Roles: Admin, Teacher, Student)
  const ownerAdminUser = await prisma.user.upsert({
    where: { email: "yhareram413@gmail.com" },
    update: { fullName: "Hareram Yadav" },
    create: {
      email: "yhareram413@gmail.com",
      fullName: "Hareram Yadav",
      roles: {
        create: [{ role: UserRole.SCHOOL_ADMIN, isDefault: true }],
      },
    },
  });

  await prisma.userRoleAssignment.upsert({
    where: {
      userId_role: { userId: ownerAdminUser.id, role: UserRole.SCHOOL_ADMIN },
    },
    update: { isDefault: true },
    create: {
      userId: ownerAdminUser.id,
      role: UserRole.SCHOOL_ADMIN,
      isDefault: true,
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@school.edu.np" },
    update: {},
    create: {
      email: "admin@school.edu.np",
      fullName: "Ramesh Adhikari",
      roles: {
        create: [{ role: UserRole.SCHOOL_ADMIN, isDefault: true }],
      },
    },
  });

  const teacherUser = await prisma.user.upsert({
    where: { email: "teacher@school.edu.np" },
    update: {},
    create: {
      email: "teacher@school.edu.np",
      fullName: "Sita Sharma",
      roles: {
        create: [{ role: UserRole.TEACHER, isDefault: true }],
      },
    },
  });

  const rajanTeacherUser = await prisma.user.upsert({
    where: { email: "rajanprasaila@gmail.com" },
    update: { fullName: "Rajan Prasaila" },
    create: {
      email: "rajanprasaila@gmail.com",
      fullName: "Rajan Prasaila",
      roles: {
        create: [{ role: UserRole.TEACHER, isDefault: true }],
      },
    },
  });

  await prisma.userRoleAssignment.upsert({
    where: {
      userId_role: { userId: rajanTeacherUser.id, role: UserRole.TEACHER },
    },
    update: { isDefault: true },
    create: {
      userId: rajanTeacherUser.id,
      role: UserRole.TEACHER,
      isDefault: true,
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: "student@school.edu.np" },
    update: {},
    create: {
      email: "student@school.edu.np",
      fullName: "Aarav Thapa",
      roles: {
        create: [{ role: UserRole.STUDENT, isDefault: true }],
      },
    },
  });

  // 7. Demo Teachers
  const teacher = await prisma.teacher.upsert({
    where: { teacherCode: "TCH-2083-001" },
    update: {},
    create: {
      teacherCode: "TCH-2083-001",
      fullName: "Sita Sharma",
      address: "Lalitpur-3, Pulchowk, Bagmati",
      contact: "+977 9841223344",
      email: "teacher@school.edu.np",
      documentType: "Citizenship",
      userId: teacherUser.id,
      subjects: {
        create: [{ subjectId: math.id }, { subjectId: science.id }],
      },
    },
  });

  await prisma.teacher.upsert({
    where: { teacherCode: "TCH-2083-002" },
    update: {
      fullName: "Rajan Prasaila",
      email: "rajanprasaila@gmail.com",
      userId: rajanTeacherUser.id,
    },
    create: {
      teacherCode: "TCH-2083-002",
      fullName: "Rajan Prasaila",
      address: "Kathmandu-10, Baneshwor, Bagmati",
      contact: "+977 9841556677",
      email: "rajanprasaila@gmail.com",
      documentType: "Citizenship",
      userId: rajanTeacherUser.id,
      subjects: {
        create: [{ subjectId: nepali.id }, { subjectId: math.id }],
      },
    },
  });

  // 8. Demo Classes
  const class10A = await prisma.schoolClass.upsert({
    where: { code: "CLS-10A" },
    update: {},
    create: {
      name: "Grade 10",
      code: "CLS-10A",
      sectionId: sectionA.id,
      capacity: 40,
      classTeacherId: teacher.id,
      subjects: {
        create: [
          { subjectId: math.id },
          { subjectId: science.id },
          { subjectId: nepali.id },
        ],
      },
    },
  });

  await prisma.schoolClass.upsert({
    where: { code: "CLS-9B" },
    update: {},
    create: {
      name: "Grade 9",
      code: "CLS-9B",
      sectionId: sectionB.id,
      capacity: 35,
    },
  });

  // 9. Demo Student (linked to Grade 10A)
  const student = await prisma.student.upsert({
    where: { studentCode: "STU-2083-001" },
    update: {},
    create: {
      studentCode: "STU-2083-001",
      rollNo: 1,
      fullName: "Aarav Thapa",
      classId: class10A.id,
      sectionId: sectionA.id,
      address: "Kathmandu-10, New Baneshwor",
      parentName: "Bikram Thapa",
      parentRelation: "Father",
      parentContact: "+977 9851122334",
      userId: studentUser.id,
    },
  });

  // Assign Aarav as Class Monitor of Grade 10A
  await prisma.schoolClass.update({
    where: { id: class10A.id },
    data: { classMonitorId: student.id },
  });

  // 10. Demo Class Fees
  const existingFees = await prisma.feeStructure.count({ where: { classId: class10A.id } });
  if (existingFees === 0) {
    await prisma.feeStructure.createMany({
      data: [
        {
          name: "Monthly Tuition Fee",
          category: "Tuition",
          classId: class10A.id,
          academicYearId: activeYear.id,
          amount: 4500.0,
          recurring: FeeRecurring.MONTHLY,
        },
        {
          name: "Annual Exam & Lab Fee",
          category: "Examination",
          classId: class10A.id,
          academicYearId: activeYear.id,
          amount: 6000.0,
          recurring: FeeRecurring.YEARLY,
        },
      ],
    });
  }

  console.log("Seed complete! Active year:", activeYear.bsYearLabel, "| Previous:", completedYear.bsYearLabel, "| Admin:", adminUser.email);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
