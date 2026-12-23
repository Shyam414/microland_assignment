// M4 – registered vs capacity per event (Recharts)
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function CapacityChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="eventId" tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip labelFormatter={(id) => data.find((e) => e.eventId === id)?.name || id} />
        <Legend />
        <Bar dataKey="capacity" name="Capacity" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
        <Bar dataKey="registered" name="Registered" fill="#4f46e5" radius={[4, 4, 0, 0]} />
        <Bar dataKey="checkedIn" name="Checked in" fill="#059669" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
