'use client';

import React from 'react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { PosTerminal } from '@/components/pos/PosTerminal';

export default function WorkerPosPage() {
  return (
    <RouteGuard allowedRole="worker">
      <PosTerminal />
    </RouteGuard>
  );
}
