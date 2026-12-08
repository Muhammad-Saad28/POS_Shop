'use client';

import React from 'react';
import { WorkerShell } from '@/components/layout/WorkerShell';

export default function WorkerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkerShell>{children}</WorkerShell>;
}
