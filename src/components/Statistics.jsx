import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, ShieldCheck } from 'lucide-react';

export default function Statistics({ sim }) {
  const { simState, successRate } = sim;
  const { metrics, historySeries } = simState;

  const summaryBars = [
    { name: 'Delivered', count: metrics.uniqueDelivered, fill: '#10b981' },
    { name: 'ACKs', count: metrics.successfulAcks, fill: '#8b5cf6' },
    { name: 'Data Lost', count: metrics.packetsLost, fill: '#f43f5e' },
    { name: 'ACK Lost', count: metrics.acksLost, fill: '#fb7185' },
    { name: 'Retries', count: metrics.retransmissions, fill: '#f59e0b' },
    { name: 'Duplicates', count: metrics.duplicatesDiscarded, fill: '#38bdf8' },
  ];

  const pieData = [
    { name: 'Successful', value: Math.max(metrics.uniqueDelivered, 0), color: '#10b981' },
    {
      name: 'Losses (DATA+ACK)',
      value: metrics.packetsLost + metrics.acksLost,
      color: '#f43f5e',
    },
    { name: 'Retransmissions', value: metrics.retransmissions, color: '#f59e0b' },
  ].filter((d) => d.value > 0);

  const fallbackPie = [{ name: 'No Data Yet', value: 1, color: '#475569' }];

  return (
    <div className="space-y-6">
      {/* Top Efficiency Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <TrendingUp className="h-4 w-4 text-blue-500" />
            Transmission Success Rate
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
            {successRate}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Unique delivered / total attempts
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <BarChart3 className="h-4 w-4 text-amber-500" />
            Retransmission Overhead
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
            {metrics.uniqueDelivered > 0
              ? ((metrics.retransmissions / metrics.uniqueDelivered) * 100).toFixed(0)
              : 0}
            %
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.retransmissions} retries for {metrics.uniqueDelivered} frames
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Duplicate Prevention
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
            {metrics.duplicatesDiscarded}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Duplicate frames safely discarded
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Success Rate Over Time */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-7">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
            Delivery &amp; Retransmission Timeline
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historySeries}>
                <defs>
                  <linearGradient id="delivGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="retryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="step" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="delivered"
                  name="Delivered"
                  stroke="#10b981"
                  fill="url(#delivGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="retransmissions"
                  name="Retransmissions"
                  stroke="#f59e0b"
                  fill="url(#retryGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Event Distribution Donut */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-5">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
            Transmission Outcome Mix
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData.length > 0 ? pieData : fallbackPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {(pieData.length > 0 ? pieData : fallbackPie).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Breakdown */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-12">
          <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
            Protocol Event Breakdown
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {summaryBars.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
