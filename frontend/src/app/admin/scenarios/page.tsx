"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Badge from "@/components/Badge";
import BulkScenarioManager from "@/components/BulkScenarioManager";
import PageWrapper from "@/components/PageWrapper";
import { useAuth } from "@/hooks/useAuth";

export default function AdminScenariosPage() {
  const router = useRouter();
  const { user, loading, isAuthenticated } = useAuth();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) {
      router.replace("/login?next=/admin/scenarios");
    }
  }, [loading, isAuthenticated, isAdmin, router]);

  if (loading || !isAuthenticated || !isAdmin) {
    return (
      <PageWrapper title="SCENARIO MANAGEMENT" subtitle="ADMIN ACCESS REQUIRED" loading>
        <div />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="SCENARIO MANAGEMENT"
      subtitle="BULK REVIEW · EXPORT · CLEANUP // ALL PLATFORM SCENARIOS"
    >
      <div className="mx-auto max-w-7xl space-y-6 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Badge label="ADMIN" variant="success" />
            <p className="font-mono text-[11px] normal-case leading-relaxed text-body-mid">
              Select scenarios for bulk export or deletion. Admins see all tenant scenarios.
            </p>
          </div>
          <Link
            href="/admin"
            className="font-mono text-[11px] font-normal uppercase tracking-caption-mono-sm text-accent-twilight hover:underline"
          >
            ← Admin Hub
          </Link>
        </div>

        <BulkScenarioManager />
      </div>
    </PageWrapper>
  );
}