'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import DomainEditor, { type DomainColumn } from '@/components/DomainEditor';
import { TabNavigation } from '@/components/TabNavigation';
import Badge from '@/components/Badge';
import { useAuth } from '@/hooks/useAuth';

type DomainTab = 'nuclear' | 'sanctions' | 'bases' | 'exercises' | 'treaties';

interface DomainConfig {
  key: DomainTab;
  label: string;
  apiPath: string;
  idKey: string;
  columns: DomainColumn[];
  readOnly?: boolean;
}

const DOMAIN_CONFIGS: DomainConfig[] = [
  {
    key: 'nuclear',
    label: 'Nuclear',
    apiPath: '/api/nuclear',
    idKey: 'country',
    readOnly: true,
    columns: [
      { key: 'country', label: 'Country', editable: false },
      { key: 'total_warheads', label: 'Total Warheads', editable: false },
      { key: 'deployed', label: 'Deployed', editable: false },
      { key: 'doctrine', label: 'Doctrine', editable: false },
      { key: 'delivery_systems_modernization', label: 'Modernization', editable: false },
    ],
  },
  {
    key: 'sanctions',
    label: 'Sanctions',
    apiPath: '/api/sanctions',
    idKey: 'target_country',
    columns: [
      { key: 'target_country', label: 'Target Country', editable: true },
      { key: 'evasion_methods', label: 'Evasion Methods', editable: true },
      { key: 'enforcement_gaps', label: 'Enforcement Gaps', editable: true },
    ],
  },
  {
    key: 'bases',
    label: 'Bases',
    apiPath: '/api/global-bases',
    idKey: 'name',
    columns: [
      { key: 'name', label: 'Name', editable: true },
      { key: 'country_code', label: 'Country', editable: true },
      { key: 'type', label: 'Type', editable: true },
      { key: 'branch', label: 'Branch', editable: true },
      { key: 'lat', label: 'Lat', editable: true },
      { key: 'lng', label: 'Lng', editable: true },
      { key: 'status', label: 'Status', editable: true },
      { key: 'strategic_role', label: 'Strategic Role', editable: true },
    ],
  },
  {
    key: 'exercises',
    label: 'Exercises',
    apiPath: '/api/exercises',
    idKey: 'name',
    columns: [
      { key: 'name', label: 'Name', editable: true },
      { key: 'type', label: 'Type', editable: true },
      { key: 'participants', label: 'Participants', editable: true },
      { key: 'location', label: 'Location', editable: true },
      { key: 'start_date', label: 'Start Date', editable: true },
      { key: 'status', label: 'Status', editable: true },
      { key: 'description', label: 'Description', editable: true },
    ],
  },
  {
    key: 'treaties',
    label: 'Treaties',
    apiPath: '/api/treaties',
    idKey: 'name',
    columns: [
      { key: 'name', label: 'Name', editable: true },
      { key: 'type', label: 'Type', editable: true },
      { key: 'signatories', label: 'Signatories', editable: true },
      { key: 'status', label: 'Status', editable: true },
      { key: 'description', label: 'Description', editable: true },
      { key: 'integrity_score', label: 'Integrity Score', editable: true },
    ],
  },
];

export default function AdminDomainsPage() {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<DomainTab>('sanctions');

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/login?next=/admin/domains');
    }
  }, [loading, isAuthenticated, router]);

  const activeConfig = DOMAIN_CONFIGS.find((config) => config.key === activeTab) ?? DOMAIN_CONFIGS[1];

  if (loading || !isAuthenticated) {
    return (
      <PageWrapper title="DOMAIN DATA EDITOR" subtitle="ADMIN ACCESS REQUIRED" loading>
        <div />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="DOMAIN DATA EDITOR"
      subtitle="ADMIN CRUD CONSOLE // NUCLEAR · SANCTIONS · BASES · EXERCISES · TREATIES"
    >
      <div className="mx-auto max-w-[1600px] space-y-6 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Badge label="ADMIN" variant="success" />
            <Link
              href="/admin"
              className="font-mono text-[10px] font-normal uppercase tracking-caption-mono-sm text-accent-twilight hover:underline"
            >
              ← Admin Hub
            </Link>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-body-mid">
            Mutations require admin bearer token
          </p>
        </div>

        <TabNavigation
          tabs={DOMAIN_CONFIGS.map((config) => ({ key: config.key, label: config.label }))}
          activeTab={activeTab}
          onChange={(key) => setActiveTab(key as DomainTab)}
        />

        <DomainEditor
          key={activeConfig.key}
          domain={activeConfig.label}
          apiPath={activeConfig.apiPath}
          columns={activeConfig.columns}
          idKey={activeConfig.idKey}
          readOnly={activeConfig.readOnly}
        />
      </div>
    </PageWrapper>
  );
}