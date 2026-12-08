'use client';

import React from 'react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { PosTerminal } from '@/components/pos/PosTerminal';

export default function AdminPosPage() {
  return (
    <RouteGuard allowedRole="admin">
      <PosTerminal />
    </RouteGuard>
  );
}
