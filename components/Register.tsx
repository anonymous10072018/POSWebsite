
import React, { useState, useMemo } from 'react';
import { Product, Sale, SaleItem, Category, Branch } from '../types';
import { Search, ShoppingCart, Trash2, ChevronRight, X, Package, Minus, Plus, MapPin, Settings } from 'lucide-react';

interface Props {
  products: Product[];
  categories: Category[];
  onSaleComplete: (sale: Sale) => void;
  theme: string;
  colorStyles: any;
  selectedBranch: string;
  branches: Branch[];
  onSelectBranch: (code: string) => void;
  onManageBranches: () => void;
}

const Register: React.FC<Props> = ({ 
  products, 
  categories: categoryList, 
  onSaleComplete, 
  theme, 
  colorStyles, 
  selectedBranch, 
  branches, 
  onSelectBranch,
  onManageBranches
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [showCartMobile, setShowCartMobile] = useState(false);

  const categoryNames = useMemo(() => ['All', ...categoryList.map(c => c.category)], [categoryList]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            p.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const addToCart = (product: Product) => {
    if (!selectedBranch) return;
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        if (product.stock > 0 && existing.quantity >= product.stock) return prev;
        return prev.map(i => i.productId === product.id 
          ? { ...i, quantity: i.quantity + 1 } 
          : i
        );
      }
      return [...prev, { 
        productId: product.id, 
        name: product.name, 
        category: product.category,
        quantity: 1, 
        priceAtSale: product.price 
      }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    setCart(prev => {
      return prev.map(item => {
        if (item.productId === productId) {
          const newQty = item.quantity + delta;
          if (newQty <= 0) return item; 
          if (product.stock > 0 && newQty > product.stock) return item;
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.productId !== productId));
  };

  const total = useMemo(() => cart.reduce((acc, i) => acc + (i.priceAtSale * i.quantity), 0), [cart]);

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const newSale: Sale = {
      id: `TRX-${Date.now().toString().slice(-6)}`,
      items: [...cart],
      total: total,
      timestamp: Date.now()
    };
    onSaleComplete(newSale);
    setCart([]);
    setShowCartMobile(false);
  };

  if (!selectedBranch) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-900 animate-in fade-in duration-500">
        <div className={`w-24 h-24 rounded-[32px] ${colorStyles.bgLight} flex items-center justify-center mb-8`}>
           <MapPin className={`w-12 h-12 ${colorStyles.text}`} />
        </div>
        <div className="text-center space-y-3 mb-10">
           <h3 className={`text-2xl font-black uppercase tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Branch Identification</h3>
           <p className="text-sm text-slate-500 max-w-xs mx-auto">Select your location to start accepting transactions.</p>
        </div>
        <div className="w-full max-w-sm grid grid-cols-1 md:grid-cols-2 gap-3">
          {branches.map(b => (
            <button key={b.id} onClick={() => onSelectBranch(b.branchCode)} className={`p-6 rounded-3xl border-2 transition-all font-black text-sm uppercase tracking-widest ${theme === 'dark' ? 'bg-slate-800 border-slate-700 hover:border-slate-500' : 'bg-white border-slate-100 hover:border-slate-300 shadow-sm'}`}>{b.branchCode}</button>
          ))}
        </div>
      </div>
    );
  }

  const CartContent = () => (
    <div className="h-full flex flex-col">
       <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black uppercase tracking-widest">Your Cart</h3>
          <span className={`px-3 py-1 rounded-full ${colorStyles.bgLight} ${colorStyles.text} text-[10px] font-black`}>{cart.length} ITEMS</span>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4">
          {cart.map(item => (
            <div key={item.productId} className="flex items-center justify-between py-4 border-b dark:border-slate-700/50">
              <div className="flex-1 min-w-0 pr-4">
                <p className="font-bold text-sm uppercase truncate mb-0.5">{item.name}</p>
                <p className={`text-xs font-black ${colorStyles.text}`}>₱{item.priceAtSale.toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-700/50 rounded-xl px-2 py-1">
                  <button onClick={() => updateQuantity(item.productId, -1)} className="text-slate-400 hover:text-slate-600"><Minus className="w-3.5 h-3.5" /></button>
                  <span className="text-xs font-black w-4 text-center">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.productId, 1)} className="text-slate-400 hover:text-slate-600"><Plus className="w-3.5 h-3.5" /></button>
                </div>
                <button onClick={() => removeFromCart(item.productId)} className="text-rose-400 p-1"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
          {cart.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center opacity-30">
               <ShoppingCart className="w-12 h-12 mb-4" />
               <p className="text-xs font-black uppercase tracking-widest">Cart is Empty</p>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between p-6 dark:bg-slate-700/30 bg-slate-50 rounded-3xl border dark:border-slate-700">
            <span className="font-black text-slate-400 uppercase text-[10px] tracking-widest">Total Payable</span>
            <span className="text-3xl font-black">₱{total.toLocaleString()}</span>
          </div>
          <button
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className={`w-full py-5 rounded-2xl font-black text-base uppercase tracking-[0.2em] shadow-xl flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-30 ${colorStyles.bg} text-white`}
          >
            Checkout <ChevronRight className="w-5 h-5" />
          </button>
        </div>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row h-full overflow-hidden bg-white dark:bg-slate-950">
      
      {/* PRODUCTS SECTION */}
      <div className="flex-1 flex flex-col overflow-hidden border-r dark:border-slate-900">
        <div className="sticky top-0 z-10 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b dark:border-slate-900 p-4 space-y-4">
           <div className="relative max-w-2xl mx-auto w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search store inventory..."
              className={`w-full pl-12 pr-6 py-3 dark:bg-slate-900 dark:text-slate-100 bg-slate-100 border-none rounded-2xl text-sm font-bold focus:ring-2 ${colorStyles.ring} outline-none`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar justify-center">
            {categoryNames.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex-shrink-0 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                  selectedCategory === cat 
                    ? `${colorStyles.bg} text-white shadow-lg` 
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 no-scrollbar content-start">
          {filteredProducts.map(product => (
            <button
              key={product.id}
              onClick={() => addToCart(product)}
              className="flex flex-col bg-slate-50 dark:bg-slate-900 rounded-[32px] overflow-hidden border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all group active:scale-95 text-left"
            >
              <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800 relative overflow-hidden">
                {product.imageUrl ? (
                  <img src={product.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400"><Package className="w-10 h-10" /></div>
                )}
                <div className={`absolute bottom-3 left-3 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 backdrop-blur font-black text-[10px] ${colorStyles.text}`}>
                  ₱{product.price}
                </div>
              </div>
              <div className="p-4 space-y-1">
                 <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{product.category}</p>
                 <h5 className="font-bold text-xs line-clamp-1 uppercase">{product.name}</h5>
                 <p className={`text-[9px] font-black ${product.stock < 10 ? 'text-rose-500' : 'text-slate-400'}`}>QTY: {product.stock}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* DESKTOP SIDEBAR CART */}
      <div className="hidden lg:block w-96 p-8 bg-slate-50 dark:bg-slate-900/30 overflow-hidden">
        <CartContent />
      </div>

      {/* MOBILE FLOATING CART BUTTON */}
      {cart.length > 0 && (
        <button
          onClick={() => setShowCartMobile(true)}
          className={`lg:hidden fixed bottom-20 right-6 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center z-50 border-4 border-white dark:border-slate-800 ${colorStyles.bg} text-white animate-bounce`}
        >
          <ShoppingCart className="w-7 h-7" />
          <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] w-6 h-6 rounded-full flex items-center justify-center font-black border-2 border-white">
            {cart.reduce((acc, i) => acc + i.quantity, 0)}
          </span>
        </button>
      )}

      {/* MOBILE CART MODAL */}
      {showCartMobile && (
        <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-md flex items-end">
          <div className="w-full dark:bg-slate-800 bg-white rounded-t-[40px] p-8 max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-6" onClick={() => setShowCartMobile(false)} />
            <CartContent />
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
