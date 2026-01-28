
import React, { useState, useEffect, useMemo } from 'react';
import { ApiService, CheckoutRecord } from '../services/api';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { Calendar, TrendingUp, FileSpreadsheet, Loader2, RefreshCcw, Filter, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Props {
  theme: string;
  colorStyles: any;
}

const Reports: React.FC<Props> = ({ theme, colorStyles }) => {
  const [history, setHistory] = useState<CheckoutRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const fetchHistory = async () => {
    setLoading(true);
    const data = await ApiService.getCheckoutHistory();
    setHistory(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const weeklyData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const data = days.map(day => ({ name: day, total: 0 }));
    
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    history.forEach(rec => {
      const ts = new Date(rec.dateCheckOut).getTime();
      if (ts >= weekAgo.getTime()) {
        const dayIdx = new Date(ts).getDay();
        data[dayIdx].total += rec.total;
      }
    });
    
    return data;
  }, [history]);

  const topItems = useMemo(() => {
    const counts: Record<string, number> = {};
    history.forEach(rec => {
      counts[rec.itemName] = (counts[rec.itemName] || 0) + rec.quantity;
    });
    
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [history]);

  const totalRevenue = history.reduce((acc, r) => acc + r.total, 0);

  // Range Validation & Record Count
  const rangeInfo = useMemo(() => {
    if (!startDate || !endDate) return { error: null, count: 0 };
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start > end) return { error: "End date is before start date", count: 0 };

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    const filtered = history.filter(rec => {
      const d = new Date(rec.dateCheckOut);
      return d >= start && d <= end;
    });

    return { error: null, count: filtered.length, filteredData: filtered };
  }, [startDate, endDate, history]);

  const canExport = startDate !== '' && endDate !== '' && !rangeInfo.error;

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setStartDate(val);
    if (endDate && val && new Date(val) > new Date(endDate)) {
      setEndDate(''); // Clear end date if it becomes invalid relative to new start
    }
  };

  const exportFilteredHistory = () => {
    if (!canExport) {
      if (rangeInfo.error) {
        alert(`Export Failed: ${rangeInfo.error}`);
      } else {
        alert("Please select both a Start Date and an End Date.");
      }
      return;
    }

    if (rangeInfo.count === 0) {
      alert(`No sales records found between ${startDate} and ${endDate}. The export has been cancelled.`);
      return;
    }

    const dataToExport = rangeInfo.filteredData!;

    let csvContent = "ID,BranchCode,Date,Category,Item,Quantity,PricePerItem,Total\n";

    dataToExport.forEach(rec => {
      const dateTimeString = new Date(rec.dateCheckOut).toLocaleString().replace(/"/g, '""');
      const category = (rec.category || 'Uncategorized').replace(/"/g, '""');
      const itemName = rec.itemName.replace(/"/g, '""');
      
      csvContent += `${rec.id},"${rec.branchCode}","${dateTimeString}","${category}","${itemName}",${rec.quantity},${rec.pricePerItem.toFixed(2)},${rec.total.toFixed(2)}\n`;
    });

    const exportTotal = dataToExport.reduce((acc, r) => acc + r.total, 0);
    csvContent += `\n,,,,,Range Total,${exportTotal.toFixed(2)}\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `POS_Sales_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartColor = useMemo(() => {
    const colors: Record<string, string> = {
      orange: '#f97316',
      blue: '#2563eb',
      emerald: '#10b981',
      purple: '#9333ea',
      rose: '#e11d48',
      slate: '#334155'
    };
    return colors[colorStyles.bg.split('-')[1]] || '#f97316';
  }, [colorStyles]);

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar pb-10">
      <div className="p-4 sm:p-6 space-y-6 sm:space-y-8 transition-colors dark:bg-slate-900">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold dark:text-slate-100 text-slate-900 truncate uppercase tracking-tight">Cloud Stats</h2>
              <p className="text-slate-500 text-[10px] sm:text-xs uppercase font-bold tracking-widest">Real-time DB Sync</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
               <button 
                onClick={fetchHistory}
                className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border dark:border-slate-700 shadow-sm text-slate-400 hover:text-slate-600 active:scale-95 transition-transform`}
              >
                <RefreshCcw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Date Range Selector Card with Export Button */}
          <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm space-y-4">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className={`w-3.5 h-3.5 ${colorStyles.text}`} />
                  <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Excel Exporter</span>
                </div>
                {canExport && rangeInfo.count > 0 ? (
                  <div className="flex items-center gap-1 text-emerald-500">
                    <CheckCircle2 className="w-3 h-3" />
                    <span className="text-[9px] font-black uppercase tracking-tight">{rangeInfo.count} Records Ready</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-rose-500">
                    <AlertCircle className="w-3 h-3" />
                    <span className="text-[8px] font-bold uppercase tracking-tight">
                      {rangeInfo.error || (startDate && endDate && rangeInfo.count === 0 ? "No records found" : "Dates required")}
                    </span>
                  </div>
                )}
             </div>

             <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                   <span className="text-[8px] font-bold text-slate-400 uppercase block ml-1 tracking-tighter">Start Date</span>
                   <input 
                    type="date" 
                    value={startDate} 
                    onChange={handleStartDateChange}
                    className={`w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl p-2.5 text-[11px] font-bold outline-none dark:text-white transition-colors ${startDate ? colorStyles.border : 'border-slate-100 dark:border-slate-600 focus:border-slate-300'}`}
                   />
                </div>
                <div className="space-y-1">
                   <span className="text-[8px] font-bold text-slate-400 uppercase block ml-1 tracking-tighter">End Date</span>
                   <input 
                    type="date" 
                    value={endDate} 
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={`w-full bg-slate-50 dark:bg-slate-700/50 border rounded-xl p-2.5 text-[11px] font-bold outline-none dark:text-white transition-colors ${endDate && !rangeInfo.error ? colorStyles.border : 'border-slate-100 dark:border-slate-600 focus:border-slate-300'}`}
                   />
                </div>
             </div>

             <button 
              onClick={exportFilteredHistory}
              disabled={!canExport || rangeInfo.count === 0}
              className={`w-full py-4 rounded-2xl flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest shadow-lg transition-all active:scale-[0.98] ${
                canExport && rangeInfo.count > 0
                  ? `${colorStyles.bg} text-white` 
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 ${canExport && rangeInfo.count > 0 ? 'text-white' : 'text-slate-300'}`} />
              Export {canExport && rangeInfo.count > 0 ? `${rangeInfo.count} Sales` : 'Range'}
            </button>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Revenue</p>
            <h3 className="text-2xl sm:text-3xl font-black dark:text-slate-100 text-slate-900">₱{totalRevenue.toLocaleString()}</h3>
          </div>
          <div className={`w-12 h-12 sm:w-14 sm:h-14 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0`}>
            <TrendingUp className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
        </div>

        {/* Weekly Trend Chart */}
        <div className="space-y-4">
          <h4 className={`text-[9px] sm:text-xs font-black uppercase tracking-widest dark:text-slate-400 text-slate-400 flex items-center gap-2`}>
            <Calendar className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${colorStyles.text}`} />
            7-Day Growth
          </h4>
          <div className="h-48 sm:h-64 bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm">
            {loading ? (
               <div className="h-full flex items-center justify-center"><Loader2 className={`w-6 h-6 sm:w-8 sm:h-8 ${colorStyles.text} animate-spin`} /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColor} stopOpacity={0.1}/>
                      <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? "#334155" : "#f1f5f9"} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#94a3b8'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#94a3b8'}} tickFormatter={(val) => `₱${val}`} />
                  <Tooltip 
                    formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Revenue']}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff', fontSize: '10px' }}
                  />
                  <Area type="monotone" dataKey="total" stroke={chartColor} strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Products Bar Chart */}
        <div className="space-y-4 pb-20">
          <h4 className="text-[9px] sm:text-xs font-black uppercase tracking-widest dark:text-slate-400 text-slate-400">Best Sellers</h4>
          <div className="h-48 sm:h-64 bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm">
            {loading ? (
               <div className="h-full flex items-center justify-center"><Loader2 className={`w-6 h-6 sm:w-8 sm:h-8 ${colorStyles.text} animate-spin`} /></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topItems} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={60} tick={{fontSize: 8, fill: '#64748b', fontWeight: 'bold'}} />
                  <Tooltip cursor={{fill: 'transparent'}} />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {topItems.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? chartColor : `${chartColor}aa`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
