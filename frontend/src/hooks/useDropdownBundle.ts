"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

export interface DropdownBundle {
  sections: { id: string; name: string }[];
  classes: {
    id: string;
    name: string;
    code: string;
    sectionId: string;
    section: { id: string; name: string };
  }[];
  subjects: { id: string; name: string; code: string }[];
  teachers: { id: string; fullName: string; teacherCode: string }[];
  students: {
    id: string;
    fullName: string;
    studentCode: string;
    rollNo: number;
    classId: string;
  }[];
  academicYears: {
    id: string;
    label: string;
    bsYearLabel: string;
    status: "DRAFT" | "ACTIVE" | "COMPLETED";
  }[];
  customOptions: Record<
    string,
    {
      id: string;
      category: string;
      label: string;
      value: string;
      sortOrder: number;
      isSystem: boolean;
    }[]
  >;
}

export function useDropdownBundle() {
  const queryClient = useQueryClient();

  const query = useQuery<DropdownBundle>({
    queryKey: ["dropdown-bundle"],
    queryFn: () => apiFetch<DropdownBundle>("/custom-options/bundle"),
    staleTime: 60_000,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["dropdown-bundle"] });
  };

  return { ...query, invalidate };
}
