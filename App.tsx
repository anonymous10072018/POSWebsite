
import React, { useState, useEffect, useMemo } from 'react';
import { ViewState, Product, Sale, ThemeColor, Category, Branch } from './types';
import { StorageService } from './services/storage';
import { ApiService } from './services/api';
import Register from './components/Register';
import FastService from './components/FastService';
import Inventory from './components/Inventory';
import Reports from './components/Reports';
import Dashboard from './components/Dashboard';
import { 
  LayoutDashboard, 
  Store, 
  Package, 
  BarChart3, 
  Settings as SettingsIcon,
  Plus,
  X,
  Moon,
  Sun,
  Palette,
  Database,
  Save,
  Loader2,
  Check,
  Search,
  Trash2,
  AlertCircle,
  Edit2,
  MapPin,
  Building2,
  ChevronRight,
  ChevronLeft,
  Settings2,
  Tags,
  AlertTriangle,
  Zap,
  ShoppingCart,
  Menu
} from 'lucide-react';

const COLOR_OPTIONS: { name: string, value: ThemeColor, class: string }[] = [
  { name: 'Orange', value: 'orange', class: 'bg-orange-600' },
  { name: 'Blue', value: 'blue', class: 'bg-blue-600' },
  { name: 'Emerald', value: 'emerald', class: 'bg-emerald-600' },
  { name: 'Purple', value: 'purple', class: 'bg-purple-600' },
  { name: 'Rose', value: 'rose', class: 'bg-rose-600' },
  { name: 'Slate', value: 'slate', class: 'bg-slate-700' },
];

type SettingsPage = 'menu' | 'general' | 'categories' | 'branches';

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewState>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  
  const [showSettings, setShowSettings] = useState(false);
  const [activeSettingsPage, setActiveSettingsPage] = useState<SettingsPage>('menu');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [primaryColor, setPrimaryColor] = useState<ThemeColor>('orange');
  const [storeName, setStoreName] = useState("My POS Store");
  
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedName, setLastSyncedName] = useState("");
  const [syncSuccess, setSyncSuccess] = useState(false);

  useEffect(() => {
    setProducts(StorageService.loadProducts());
    setSales(StorageService.loadSales());
    setTheme(StorageService.getTheme());
    setPrimaryColor(StorageService.getThemeColor());
    setSelectedBranch(StorageService.getSelectedBranch());
    
    const localStoreName = StorageService.getStoreName();
    setStoreName(localStoreName);
    setLastSyncedName(localStoreName);
    
    if (StorageService.getTheme() === 'dark') {
      document.documentElement.classList.add('dark');
    }

    syncFromRemote();
  }, []);

  useEffect(() => {
    document.title = storeName;
  }, [storeName]);

  const syncFromRemote = async () => {
    const remoteName = await ApiService.getStoreName();
    if (remoteName) {
      setStoreName(remoteName);
      setLastSyncedName(remoteName);
      StorageService.setStoreName(remoteName);
    }
    const remoteCats = await ApiService.getCategories();
    if (remoteCats) setCategories(remoteCats);
    const remoteProducts = await ApiService.getProducts();
    if (remoteProducts && remoteProducts.length > 0) {
      setProducts(remoteProducts);
      StorageService.saveProducts(remoteProducts);
    }
    const remoteBranches = await ApiService.getBranches();
    if (remoteBranches) setBranches(remoteBranches);
  };

  const colorStyles = useMemo(() => {
    const c = primaryColor;
    return {
      bg: `bg-${c}-600`,
      bgLight: `bg-${c}-50 dark:bg-${c}-900/20`,
      text: `text-${c}-600 dark:text-${c}-400`,
      border: `border-${c}-500`,
      borderLight: `border-${c}-100 dark:border-${c}-800`,
      accent: `text-${c}-500`,
      ring: `focus:ring-${c}-500`,
      shadow: `shadow-${c}-200`
    };
  }, [primaryColor]);

  const handleUpdateStoreRemote = async () => {
    if (!storeName.trim() || storeName === lastSyncedName) return;
    setIsSyncing(true);
    const success = await ApiService.updateStoreName(storeName.trim());
    if (success) {
      setLastSyncedName(storeName.trim());
      StorageService.setStoreName(storeName.trim());
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 3000);
    }
    setIsSyncing(false);
  };

  const handleSaleComplete = async (newSale: Sale) => {
    const updatedSales = [...sales, newSale];
    const updatedProducts = products.map(p => {
      const soldItem = newSale.items.find(si => si.productId === p.id);
      if (soldItem && p.stock !== 0) {
        return { ...p, stock: Math.max(0, p.stock - soldItem.quantity) };
      }
      return p;
    });
    
    setSales(updatedSales);
    setProducts(updatedProducts);
    StorageService.saveSales(updatedSales);
    StorageService.saveProducts(updatedProducts);

    for (const item of newSale.items) {
      await ApiService.checkoutItem({
        branchCode: selectedBranch,
        category: item.category,
        itemName: item.name,
        pricePerItem: item.priceAtSale,
        quantity: item.quantity
      });
    }

    setActiveView('dashboard');
  };

  const handleSelectBranch = (code: string) => {
    setSelectedBranch(code);
    StorageService.setSelectedBranch(code);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    StorageService.setTheme(newTheme);
    document.documentElement.classList.toggle('dark');
  };

  const handleAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const result = await ApiService.createCategory(trimmed);
    if (result) {
      setCategories(prev => [result, ...prev]);
      setNewCatName('');
    }
  };

  const handleUpdateCategory = async (id: number) => {
    const trimmed = editingCatName.trim();
    if (!trimmed) return;
    const result = await ApiService.updateCategory(id, trimmed);
    if (result) {
      setCategories(prev => prev.map(c => c.id === id ? result : c));
      setEditingCatId(null);
    }
  };

  const handleDeleteCategory = (id: number) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete Category?',
      message: 'This will remove the category from the database. Existing items will remain.',
      onConfirm: async () => {
        if (await ApiService.deleteCategory(id)) {
          setCategories(prev => prev.filter(c => c.id !== id));
        }
        setConfirmState(p => ({ ...p, isOpen: false }));
      }
    });
  };

  const handleAddBranch = async () => {
    const trimmed = newBranchCode.trim();
    if (!trimmed) return;
    const result = await ApiService.createBranch(trimmed);
    if (result) {
      setBranches(prev => [result, ...prev]);
      setNewBranchCode('');
    }
  };

  const handleUpdateBranch = async (id: number) => {
    const trimmed = editingBranchCode.trim();
    if (!trimmed) return;
    const result = await ApiService.updateBranch(id, trimmed);
    if (result) {
      setBranches(prev => prev.map(b => b.id === id ? result : b));
      setEditingBranchId(null);
    }
  };

  const handleDeleteBranch = (id: number) => {
    setConfirmState({
      isOpen: true,
      title: 'Remove Branch Code?',
      message: 'Are you sure? This branch code will be deleted from the cloud.',
      onConfirm: async () => {
        const branchToDelete = branches.find(b => b.id === id);
        if (await ApiService.deleteBranch(id)) {
          setBranches(prev => prev.filter(b => b.id !== id));
          if (selectedBranch === branchToDelete?.branchCode) {
            setSelectedBranch("");
            StorageService.setSelectedBranch("");
          }
        }
        setConfirmState(p => ({ ...p, isOpen: false }));
      }
    });
  };

  // UI Local States for Settings
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');
  const [editingBranchId, setEditingBranchId] = useState<number | null>(null);
  const [editingBranchCode, setEditingBranchCode] = useState('');

  return (
    <div className={`flex h-screen w-full transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950' : 'bg-slate-50'}`}>
      
      {/* PERSISTENT SIDEBAR - Desktop Only */}
      <aside className={`hidden md:flex flex-col w-64 border-r transition-colors ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="p-6 flex items-center gap-3">
          <div className={`w-10 h-10 ${colorStyles.bg} rounded-xl flex items-center justify-center shadow-lg`}>
            <Store className="w-5 h-5 text-white" />
          </div>
          <div className="overflow-hidden">
            <h1 className={`text-sm font-black truncate ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>{storeName}</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest truncate">{selectedBranch || 'No Branch'}</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <SidebarItem active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} icon={<LayoutDashboard className="w-5 h-5" />} label="Dashboard" colorStyles={colorStyles} theme={theme} />
          <SidebarItem active={activeView === 'register'} onClick={() => setActiveView('register')} icon={<ShoppingCart className="w-5 h-5" />} label="Register" colorStyles={colorStyles} theme={theme} />
          <SidebarItem active={activeView === 'fast-service'} onClick={() => setActiveView('fast-service')} icon={<Zap className="w-5 h-5" />} label="Fast Service" colorStyles={colorStyles} theme={theme} />
          <SidebarItem active={activeView === 'inventory'} onClick={() => setActiveView('inventory')} icon={<Package className="w-5 h-5" />} label="Inventory" colorStyles={colorStyles} theme={theme} />
          <SidebarItem active={activeView === 'reports'} onClick={() => setActiveView('reports')} icon={<BarChart3 className="w-5 h-5" />} label="Analytics" colorStyles={colorStyles} theme={theme} />
        </nav>

        <div className="p-4 mt-auto">
          <button 
            onClick={() => { setShowSettings(true); setActiveSettingsPage('menu'); }}
            className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${theme === 'dark' ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <SettingsIcon className="w-5 h-5" />
            <span className="text-sm font-bold">Settings</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* MOBILE HEADER - Hidden on Desktop */}
        <header className={`md:hidden px-4 py-3 border-b flex items-center justify-between sticky top-0 z-20 transition-colors ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className={`w-8 h-8 flex-shrink-0 ${colorStyles.bg} rounded-lg flex items-center justify-center shadow`}>
              <Store className="w-4 h-4 text-white" />
            </div>
            <h1 className={`text-xs font-black truncate transition-colors ${theme === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>{storeName}</h1>
          </div>
          <button onClick={() => { setShowSettings(true); setActiveSettingsPage('menu'); }} className="p-2 text-slate-400">
            <SettingsIcon className="w-5 h-5" />
          </button>
        </header>

        {/* VIEW CONTAINER */}
        <main className="flex-1 relative overflow-hidden">
          {activeView === 'dashboard' && <Dashboard sales={sales} products={products} theme={theme} colorStyles={colorStyles} storeName={storeName} />}
          {activeView === 'register' && (
            <Register 
              products={products} 
              categories={categories} 
              onSaleComplete={handleSaleComplete} 
              theme={theme} 
              colorStyles={colorStyles}
              selectedBranch={selectedBranch}
              branches={branches}
              onSelectBranch={handleSelectBranch}
              onManageBranches={() => { setShowSettings(true); setActiveSettingsPage('branches'); }}
            />
          )}
          {activeView === 'fast-service' && (
            <FastService 
              products={products} 
              categories={categories} 
              onSaleComplete={handleSaleComplete} 
              theme={theme} 
              colorStyles={colorStyles} 
              selectedBranch={selectedBranch}
              branches={branches}
              onSelectBranch={handleSelectBranch}
              onManageBranches={() => { setShowSettings(true); setActiveSettingsPage('branches'); }}
            />
          )}
          {activeView === 'inventory' && <Inventory products={products} categories={categories} onUpdateProducts={(p) => { setProducts(p); StorageService.saveProducts(p); }} theme={theme} colorStyles={colorStyles} />}
          {activeView === 'reports' && <Reports theme={theme} colorStyles={colorStyles} />}
        </main>

        {/* MOBILE NAVIGATION - Hidden on Desktop */}
        <nav className={`md:hidden border-t px-2 py-1 flex justify-between items-center z-20 pb-safe transition-colors ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <NavItem active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} icon={<LayoutDashboard className="w-5 h-5" />} label="Home" activeClass={colorStyles.text} theme={theme} />
          <NavItem active={activeView === 'register'} onClick={() => setActiveView('register')} icon={<ShoppingCart className="w-5 h-5" />} label="Cart" activeClass={colorStyles.text} theme={theme} />
          <NavItem active={activeView === 'fast-service'} onClick={() => setActiveView('fast-service')} icon={<Zap className="w-5 h-5" />} label="Fast" activeClass={colorStyles.text} theme={theme} />
          <NavItem active={activeView === 'inventory'} onClick={() => setActiveView('inventory')} icon={<Package className="w-5 h-5" />} label="Items" activeClass={colorStyles.text} theme={theme} />
          <NavItem active={activeView === 'reports'} onClick={() => setActiveView('reports')} icon={<BarChart3 className="w-5 h-5" />} label="Stats" activeClass={colorStyles.text} theme={theme} />
        </nav>
      </div>

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
          <div className={`rounded-3xl w-full max-w-lg flex flex-col shadow-2xl h-[85vh] md:h-[70vh] overflow-hidden transition-colors ${theme === 'dark' ? 'bg-slate-800' : 'bg-white'}`}>
            <div className={`px-6 py-5 border-b flex items-center justify-between ${theme === 'dark' ? 'border-slate-700' : 'border-slate-100'}`}>
              <div className="flex items-center gap-3">
                 {activeSettingsPage !== 'menu' && (
                  <button onClick={() => setActiveSettingsPage('menu')} className="p-1 hover:text-slate-400"><ChevronLeft className="w-5 h-5" /></button>
                )}
                <h3 className="text-lg font-black uppercase tracking-widest">{activeSettingsPage}</h3>
              </div>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {activeSettingsPage === 'menu' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SettingsMenuBtn icon={<Settings2 className="w-6 h-6" />} label="General Info" desc="Store branding" onClick={() => setActiveSettingsPage('general')} theme={theme} />
                  <SettingsMenuBtn icon={<Tags className="w-6 h-6" />} label="Categories" desc="Item group list" onClick={() => setActiveSettingsPage('categories')} theme={theme} />
                  <SettingsMenuBtn icon={<Building2 className="w-6 h-6" />} label="Branches" desc="Cloud sync codes" onClick={() => setActiveSettingsPage('branches')} theme={theme} />
                   <button onClick={() => { 
                      setConfirmState({
                        isOpen: true,
                        title: 'Factory Reset?',
                        message: 'Clear all local storage? Cloud data is safe.',
                        onConfirm: () => StorageService.resetData()
                      });
                    }} className="col-span-full py-4 bg-rose-600/10 text-rose-600 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-rose-600/20">
                      Reset Local Data
                    </button>
                </div>
              )}

              {activeSettingsPage === 'general' && (
                <div className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Store Name</label>
                    <div className="flex gap-2">
                      <input type="text" value={storeName} onChange={e => setStoreName(e.target.value)} className={`flex-1 p-3 rounded-xl border ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-slate-50 border-slate-200'}`} />
                      <button onClick={handleUpdateStoreRemote} className={`p-3 rounded-xl ${colorStyles.bg} text-white`}><Save className="w-5 h-5" /></button>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Dark Mode</span>
                      <button onClick={toggleTheme} className={`w-12 h-6 rounded-full p-1 transition-colors ${theme === 'dark' ? colorStyles.bg : 'bg-slate-300'}`}>
                        <div className={`w-4 h-4 bg-white rounded-full transition-transform ${theme === 'dark' ? 'translate-x-6' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {COLOR_OPTIONS.map(opt => (
                        <button key={opt.value} onClick={() => {setPrimaryColor(opt.value); StorageService.setThemeColor(opt.value);}} className={`w-8 h-8 rounded-full ${opt.class} ${primaryColor === opt.value ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSettingsPage === 'categories' && (
                <div className="space-y-6">
                  <div className="flex gap-2">
                    <input type="text" placeholder="Snacks..." className={`flex-1 p-3 rounded-xl border ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-200'}`} value={newCatName} onChange={e => setNewCatName(e.target.value)} />
                    <button onClick={handleAddCategory} className={`p-3 rounded-xl ${colorStyles.bg} text-white`}><Plus className="w-5 h-5" /></button>
                  </div>
                  <div className="space-y-2">
                    {categories.map(c => (
                      <div key={c.id} className={`flex items-center justify-between p-3 rounded-xl border ${theme === 'dark' ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-100'}`}>
                         <span className="text-sm font-bold">{c.category}</span>
                         <button onClick={() => handleDeleteCategory(c.id)} className="text-rose-400 p-2"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSettingsPage === 'branches' && (
                <div className="space-y-6">
                   <div className="space-y-3">
                    <label className="text-[10px] uppercase font-bold text-slate-400">Select Active Branch</label>
                    <select value={selectedBranch} onChange={(e) => handleSelectBranch(e.target.value)} className={`w-full p-3 rounded-xl border ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-200'}`}>
                      <option value="">No branch</option>
                      {branches.map(b => <option key={b.id} value={b.branchCode}>{b.branchCode}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    {branches.map(b => (
                      <div key={b.id} className={`flex items-center justify-between p-3 rounded-xl border ${theme === 'dark' ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-100'}`}>
                        <span className="text-sm font-bold">{b.branchCode}</span>
                        <button onClick={() => handleDeleteBranch(b.id)} className="text-rose-400 p-2"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SidebarItem: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string; colorStyles: any, theme: string }> = ({ active, onClick, icon, label, colorStyles, theme }) => (
  <button 
    onClick={onClick} 
    className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all duration-300 group ${
      active 
        ? `${colorStyles.bg} text-white shadow-lg` 
        : `${theme === 'dark' ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-50'}`
    }`}
  >
    <div className={`transition-transform duration-300 ${active ? 'scale-110' : 'group-hover:scale-110'}`}>{icon}</div>
    <span className="text-sm font-black uppercase tracking-widest">{label}</span>
  </button>
);

const NavItem: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string; activeClass: string, theme: string }> = ({ active, onClick, icon, label, activeClass, theme }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-0.5 py-1 px-2 transition-all min-w-[50px] ${active ? activeClass : (theme === 'dark' ? 'text-slate-500' : 'text-slate-400')}`}>
    <div className={`transition-transform duration-300 ${active ? 'scale-110' : 'scale-100'}`}>{icon}</div>
    <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

const SettingsMenuBtn: React.FC<{ icon: React.ReactNode, label: string, desc: string, onClick: () => void, theme: string }> = ({ icon, label, desc, onClick, theme }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-4 p-5 rounded-[24px] text-left transition-all border group active:scale-[0.98] ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-100 shadow-sm text-slate-900'}`}>
    <div className={`p-3 rounded-2xl transition-all flex-shrink-0 ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'} group-hover:scale-110`}>{icon}</div>
    <div className="flex-1 overflow-hidden"><h4 className="text-sm font-bold truncate">{label}</h4><p className="text-[10px] text-slate-500 truncate">{desc}</p></div>
    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform flex-shrink-0" />
  </button>
);

export default App;
