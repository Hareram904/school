import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { GraduationCap } from "lucide-react";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-teal-50/40 px-4 py-10">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-900 text-white shadow-md">
          <GraduationCap className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Create School Account
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Sign up with Google or Email &amp; Password
        </p>
      </div>
      <Suspense fallback={<div className="text-sm text-slate-500">Loading sign-up...</div>}>
        <SignUp forceRedirectUrl="/select-role" />
      </Suspense>
    </div>
  );
}
