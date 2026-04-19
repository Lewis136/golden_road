'use client';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

type ChartDatum = {
  date: string;
  price: number;
};

export default function ETFChart({ data }: { data: ChartDatum[] }) {
  if (!data || data.length === 0) return <div className="h-full w-full flex items-center justify-center text-gray-600">Loading Chart...</div>;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis dataKey="date" hide />
        <YAxis domain={['auto', 'auto']} hide />
        <Tooltip 
          contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
          itemStyle={{ color: '#3b82f6', fontWeight: 'bold' }}
          labelStyle={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}
        />
        <Area 
          type="monotone" 
          dataKey="price" 
          stroke="#3b82f6" 
          strokeWidth={3} 
          fillOpacity={1} 
          fill="url(#colorPrice)" 
          animationDuration={1000}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
