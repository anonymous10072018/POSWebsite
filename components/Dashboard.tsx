
import React, { useState, useEffect, useMemo } from 'react';
import { Sale, Product } from '../types';
import { ApiService, CheckoutRecord } from '../services/api';
import { getBusinessInsights } from '../services/gemini';
import { TrendingUp, ShoppingBag, CreditCard, Sparkles, Clock, Loader2, RefreshCcw } from 'lucide-react';

interface Props {
  sales: Sale[];
  products: Product[];
  theme: string;
  colorStyles: any;
  storeName: string;
}

const Dashboard: React.FC<Props> = ({ sales: localSales, products, theme, colorStyles, storeName }) => {
  const [insights, setInsights] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [dbHistory, setDbHistory] = useState<CheckoutRecord[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);

  const fetchStats = async () => {
    setLoadingStats(true);
    const history = await ApiService.getCheckoutHistory();
    setDbHistory(history);
    setLoadingStats(false);
  };

  useEffect(() => {
    fetchStats();
  }, [localSales.length]);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTime = today.getTime();
    
    const todayRecords = dbHistory.filter(rec => {
      const recDate = new Date(rec.dateCheckOut);
      recDate.setHours(0,0,0,0);
      return recDate.getTime() === todayTime;
    });

    const totalToday = todayRecords.reduce((acc, rec) => acc + rec.total, 0);
    
    return {
      todayItemsCount: todayRecords.reduce((acc, rec) => acc + rec.quantity, 0),
      todayTotal: totalToday,
      inventoryCount: products.length,
      recentRecords: dbHistory.slice(0, 8)
    };
  }, [dbHistory, products]);

  useEffect(() => {
    const loadInsights = async () => {
      if (dbHistory.length > 0) {
        setLoadingInsights(true);
        const data = await getBusinessInsights(localSales, products);
        setInsights(data || null);
        setLoadingInsights(false);
      }
    };
    loadInsights();
  }, [dbHistory.length]);

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar p-6 md:p-10 space-y-10">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-black dark:text-slate-100 text-slate-900 uppercase tracking-tighter">Command Center</h2>
          <p className="text-slate-500 text-sm font-medium uppercase tracking-widest">Live from {storeName}</p>
        </div>
        <button onClick={fetchStats} className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-2xl text-xs font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all active:scale-95">
          <RefreshCcw className={`w-4 h-4 ${loadingStats ? 'animate-spin' : ''}`} /> Sync DB
        </button>
      </div>

      {/* METRIC GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Revenue Today" value={`₱${stats.todayTotal.toLocaleString()}`} icon={<CreditCard />} loading={loadingStats} colorStyles={colorStyles} />
        <StatCard title="Total Sold" value={stats.todayItemsCount.toString()} icon={<ShoppingBag />} loading={loadingStats} colorStyles={colorStyles} variant="emerald" />
        <StatCard title="Inventory SKUs" value={stats.inventoryCount.toString()} icon={<Clock />} loading={loadingStats} colorStyles={colorStyles} variant="blue" />
        <StatCard title="Sales Growth" value="+12.5%" icon={<TrendingUp />} loading={loadingStats} colorStyles={colorStyles} variant="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* AI INSIGHTS PANEL */}
        <div className="lg:col-span-1 space-y-4">
          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${colorStyles.text}`} /> Intelligence
          </h4>
          <div className={`bg-white dark:bg-slate-800 rounded-[32px] p-8 border ${colorStyles.borderLight} shadow-sm relative overflow-hidden h-full min-h-[300px]`}>
            <div className="absolute -top-10 -right-10 opacity-5">
                <Sparkles className={`w-40 h-40 ${colorStyles.text}`} />
            </div>
            {loadingInsights ? (
              <div className="flex flex-col gap-4 animate-pulse">
                <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-lg w-full"></div>
                <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-lg w-5/6"></div>
                <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded-lg w-4/6"></div>
              </div>
            ) : (
              <div className="relative z-10 text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {insights || "Generate more sales to trigger predictive cloud analysis for your store inventory."}
              </div>
            )}
          </div>
        </div>

        {/* TRANSACTION FEED */}
        <div className="lg:col-span-2 space-y-4">
           <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
            <Clock className="w-4 h-4" /> Live Feed
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stats.recentRecords.map((rec) => (
              <div key={rec.id} className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-5 rounded-[24px] flex justify-between items-center shadow-sm hover:border-slate-300 transition-all cursor-default">
                <div className="min-w-0 pr-4">
                  <p className="text-sm font-black uppercase dark:text-slate-100 text-slate-800 truncate mb-1">{rec.itemName}</p>
                  <div className="flex gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    <span className={colorStyles.text}>{rec.branchCode}</span>
                    <span>•</span>
                    <span>{new Date(rec.dateCheckOut).toLocaleTimeString()}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-black ${colorStyles.text}`}>₱{rec.total.toLocaleString()}</p>
                  <p className="text-[9px] font-black text-slate-400 uppercase">Qty: {rec.quantity}</p>
                </div>
              </div>
            ))}
            {stats.recentRecords.length === 0 && (
              <div className="col-span-full py-20 text-center bg-slate-50 dark:bg-slate-800/50 rounded-[32px] border-2 border-dashed border-slate-200 dark:border-slate-700">
                 <p className="text-slate-400 text-sm italic">Synchronize with cloud to view latest activity</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

interface CardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  loading: boolean;
  colorStyles: any;
  variant?: 'emerald' | 'blue' | 'purple' | 'default';
}

const StatCard: React.FC<CardProps> = ({ title, value, icon, loading, colorStyles, variant = 'default' }) => {
  const bgMap = {
    emerald: 'bg-emerald-500 shadow-emerald-200',
    blue: 'bg-blue-600 shadow-blue-200',
    purple: 'bg-purple-600 shadow-purple-200',
    default: `${colorStyles.bg} ${colorStyles.shadow}`
  };

  return (
    <div className={`${bgMap[variant]} p-6 rounded-[32px] text-white shadow-xl relative overflow-hidden transition-transform hover:-translate-y-1`}>
      {loading && <div className="absolute inset-0 bg-black/10 flex items-center justify-center backdrop-blur-sm"><Loader2 className="w-6 h-6 animate-spin" /></div>}
      <div className="flex justify-between items-start mb-4">
        <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">{icon}</div>
      </div>
      <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">{title}</p>
      <h3 className="text-3xl font-black">{value}</h3>
    </div>
  );
};

export default Dashboard;
