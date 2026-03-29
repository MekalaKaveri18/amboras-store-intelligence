'use client';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import type { ChartDay } from '@/types';
import { formatCurrency, formatShortDate } from '@/lib/utils';
import styles from './RevenueChart.module.css';

interface Props { data: ChartDay[] }

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipDate}>{label}</p>
      <p className={styles.tooltipRevenue}>{formatCurrency(payload[0]?.value ?? 0)}</p>
      <p className={styles.tooltipOrders}>{payload[1]?.value ?? 0} orders</p>
    </div>
  );
}

export function RevenueChart({ data }: Props) {
  const formatted = data.map(d => ({
    ...d,
    date: formatShortDate(d.date),
    revenue: parseFloat(d.revenue as any),
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={formatted} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#6c63ff" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#6c63ff" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="ordersGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#10b981" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 11, fill: '#7c7c96' }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tickFormatter={(v) => `$${v}`}
          tick={{ fontSize: 11, fill: '#7c7c96' }}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="#6c63ff"
          strokeWidth={2}
          fill="url(#revenueGrad)"
          dot={false}
          activeDot={{ r: 4, fill: '#6c63ff', stroke: '#0a0a0f', strokeWidth: 2 }}
        />
        <Area
          type="monotone"
          dataKey="purchases"
          stroke="#10b981"
          strokeWidth={1.5}
          fill="url(#ordersGrad)"
          dot={false}
          activeDot={{ r: 3, fill: '#10b981' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
