'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '@/lib/format';
import { RevenuePoint } from '@/services/analytics';

interface RevenueChartProps {
  data: RevenuePoint[];
  height?: number;
}

export function RevenueChart({ data, height = 280 }: RevenueChartProps) {
  return (
    <div style={{ width: '100%', height }} className="min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="Bilal TradersRevenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#009A9F" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#009A9F" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(15, 23, 42, 0.14)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#172337', fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#172337', fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={74}
            tickFormatter={(v) => `Rs. ${Number(v).toLocaleString('en-PK')}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              borderColor: 'rgba(0, 156, 166, 0.35)',
              borderRadius: '12px',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
              color: '#172337',
              fontSize: '12px',
            }}
            labelStyle={{ color: '#009A9F', fontWeight: 600 }}
            formatter={(value, _name, item) => {
              const num = typeof value === 'number' ? value : Number(value ?? 0);
              const count =
                (item?.payload as RevenuePoint | undefined)?.salesCount ?? 0;
              return [`${formatCurrency(num)} (${count} sales)`, 'Revenue'];
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#009A9F"
            strokeWidth={2.5}
            fill="url(#Bilal TradersRevenueGrad)"
            activeDot={{ r: 5, fill: '#009A9F', stroke: '#FFFFFF', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
