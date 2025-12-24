import { useEffect, useState } from "react";
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  query, 
  where 
} from "firebase/firestore";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { 
  FaCartPlus, 
  FaCashRegister, 
  FaMagnifyingGlass,
  FaArrowLeftLong,
  FaClockRotateLeft,
  FaArrowTrendUp
} from "react-icons/fa6";
import { FaTrash, FaMinus, FaPlus, FaCheckCircle } from "react-icons/fa";

export default function SalesPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  
  // POS States
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [view, setView] = useState("list"); // 'list' or 'pos'
  
  const [stats, setStats] = useState({
    todaySales: 0,
    monthSales: 0,
    totalOrders: 0
  });

  useEffect(() => {
    if (!currentUser) return;

    const qProducts = query(
      collection(db, "products"),
      where("userId", "==", currentUser.uid)
    );
    const unsubProducts = onSnapshot(qProducts, (snap) => {
      setProducts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qCustomers = query(
      collection(db, "customers"),
      where("userId", "==", currentUser.uid)
    );
    const unsubCustomers = onSnapshot(qCustomers, (snap) => {
      setCustomers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qSales = query(
      collection(db, "sales"),
      where("userId", "==", currentUser.uid)
    );
    const unsubSales = onSnapshot(qSales, (snap) => {
      const salesList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSales(salesList);
      calculateStats(salesList);
    });

    return () => {
      unsubProducts();
      unsubCustomers();
      unsubSales();
    };
  }, [currentUser]);

  // Lock body scroll for static layout
  useEffect(() => {
    const originalOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = originalOverflow;
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const calculateStats = (list) => {
    const today = new Date().setHours(0,0,0,0);
    const todaySales = list.filter(s => s.createdAt?.toDate() >= today)
      .reduce((sum, s) => sum + (s.total || 0), 0);
    
    const month = new Date();
    month.setDate(1);
    month.setHours(0,0,0,0);
    const monthSales = list.filter(s => s.createdAt?.toDate() >= month)
      .reduce((sum, s) => sum + (s.total || 0), 0);

    setStats({ 
      todaySales, 
      monthSales, 
      totalOrders: list.length 
    });
  };

  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert("Out of stock!");
      return;
    }
    const exists = cart.find(item => item.id === product.id);
    if (exists) {
      if (exists.quantity >= product.stock) {
        alert("Not enough stock!");
        return;
      }
      setCart(cart.map(item => 
        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const updateQuantity = (id, delta) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        const product = products.find(p => p.id === id);
        if (newQty > 0 && newQty <= product.stock) {
          return { ...item, quantity: newQty };
        }
      }
      return item;
    }));
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.salePrice * item.quantity), 0);

  const handleProcessSale = async () => {
    if (cart.length === 0) return;
    
    const saleData = {
      userId: currentUser.uid,
      items: cart,
      total: cartTotal,
      customerName: selectedCustomer || "Walk-in",
      paymentStatus: "Paid",
      createdAt: serverTimestamp(),
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`
    };

    try {
      await addDoc(collection(db, "sales"), saleData);
      setCart([]);
      setSelectedCustomer("");
      setView("list");
      alert("Sale processed successfully!");
    } catch (error) {
      alert("Error processing sale: " + error.message);
    }
  };

  const filteredItems = products.filter(p => 
    ((p.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (p.category?.toLowerCase() || "").includes(searchTerm.toLowerCase())) &&
    (categoryFilter === "" || p.category === categoryFilter)
  );

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {view === "pos" ? "Point of Sale" : "Sales Management"}
              </h1>
              <p className="text-gray-600">
                {view === "pos" ? "Create new customer transactions" : "Track and manage all customer sales and revenue"}
              </p>
            </div>
            <button
              onClick={() => setView(view === "list" ? "pos" : "list")}
              className={`px-6 py-3 rounded-xl flex items-center gap-3 transition-all font-bold shadow-lg ${
                view === "pos" 
                  ? "bg-slate-800 hover:bg-slate-900 text-white" 
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
            >
              {view === "list" ? (
                <>
                  <FaCashRegister className="text-xl" />
                  Process New Sale
                </>
              ) : (
                <>
                  <FaArrowLeftLong />
                  Back to History
                </>
              )}
            </button>
          </div>

          {view === "list" ? (
            /* Sales List View */
            <div className="space-y-8 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Today's Revenue" value={`₹${stats.todaySales.toLocaleString()}`} icon={FaArrowTrendUp} color="emerald" />
                <StatCard title="Total Orders" value={stats.totalOrders} icon={FaClockRotateLeft} color="blue" />
                <StatCard title="Monthly Revenue" value={`₹${stats.monthSales.toLocaleString()}`} icon={FaArrowTrendUp} color="purple" trend="+12%" />
              </div>

              <div className="card !p-0 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between mb-0">
                  <h3 className="text-lg font-bold text-gray-800">Recent Transactions</h3>
                </div>
                <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[220px]">
                  <table className="w-full relative">
                    <thead className="sticky top-0 z-10 bg-gray-50">
                      <tr className="table-header">
                        <th className="px-6 py-4 text-left rounded-l-xl">Invoice</th>
                        <th className="px-6 py-4 text-left">Customer</th>
                        <th className="px-6 py-4 text-left">Date</th>
                        <th className="px-6 py-4 text-right">Amount</th>
                        <th className="px-6 py-4 text-center rounded-r-xl">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map((s) => (
                        <tr key={s.id} className="table-row">
                          <td className="px-6 py-4 font-bold text-slate-700">{s.invoiceNumber}</td>
                          <td className="px-6 py-4 text-slate-600">{s.customerName}</td>
                          <td className="px-6 py-4 text-slate-500 text-sm">
                            {s.createdAt?.toDate?.()?.toLocaleDateString() || "-"}
                          </td>
                          <td className="px-6 py-4 text-right font-black text-slate-900">₹{s.total?.toFixed(2)}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-100">
                              {s.paymentStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            /* POS View - Fully Responsive Stacking */
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 animate-fadeIn items-start">
              {/* Left Column: Product Selection */}
              <div className="xl:col-span-12 order-2 xl:order-1"> {/* Cart & Summary now at Top on Mobile/Tablet */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Cart Section (2/3 width on large screens) */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="card !p-0 overflow-hidden border-2 border-slate-100">
                      <div className="bg-slate-50 p-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="font-black text-slate-800 flex items-center gap-2">
                          <FaCartPlus className="text-emerald-500" />
                          Shopping Cart ({cart.length})
                        </h3>
                        {cart.length > 0 && (
                          <button 
                            onClick={() => setCart([])}
                            className="text-[10px] font-black uppercase text-red-500 hover:text-red-600"
                          >
                            Clear All
                          </button>
                        )}
                      </div>
                      <div className="h-[400px] overflow-y-auto custom-scrollbar">
                        {cart.length > 0 ? (
                          <div className="divide-y divide-slate-50">
                            {cart.map(item => (
                              <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                                <div className="flex-1">
                                  <p className="font-bold text-slate-800">{item.name}</p>
                                  <p className="text-xs text-slate-500 font-medium">₹{item.salePrice} / {item.unit}</p>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center bg-white border border-slate-100 rounded-lg overflow-hidden shadow-sm">
                                    <button 
                                      onClick={() => updateQuantity(item.id, -1)}
                                      className="p-1 px-2 hover:bg-slate-50 text-slate-400 group-hover:text-emerald-500 transition-colors"
                                    >
                                      <FaMinus className="text-[10px]" />
                                    </button>
                                    <span className="w-8 text-center font-black text-slate-700 text-sm">{item.quantity}</span>
                                    <button 
                                      onClick={() => updateQuantity(item.id, 1)}
                                      className="p-1 px-2 hover:bg-slate-50 text-slate-400 group-hover:text-emerald-500 transition-colors"
                                    >
                                      <FaPlus className="text-[10px]" />
                                    </button>
                                  </div>
                                  <div className="w-20 text-right">
                                    <p className="font-black text-slate-900">₹{(item.salePrice * item.quantity).toFixed(2)}</p>
                                  </div>
                                  <button 
                                    onClick={() => removeFromCart(item.id)}
                                    className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                                  >
                                    <FaTrash className="text-xs" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-12 text-center text-slate-400">
                            <FaCartPlus className="mx-auto text-4xl opacity-20 mb-3" />
                            <p className="font-bold italic">Cart is empty</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Transaction Summary (1/3 width on large screens) */}
                  <div className="space-y-6 flex flex-col h-full">
                    <div className="card bg-slate-900 text-white shadow-2xl h-[456px] flex flex-col">
                      <h3 className="text-lg font-black mb-6 uppercase tracking-widest text-emerald-400 border-b border-white/5 pb-4">Transaction</h3>
                      
                      <div className="space-y-4 mb-8">
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2">Select Customer</label>
                          <select 
                            className="w-full bg-slate-800 border border-white/10 rounded-xl p-3 text-sm focus:border-emerald-500 outline-none transition-all text-white"
                            value={selectedCustomer}
                            onChange={(e) => setSelectedCustomer(e.target.value)}
                          >
                            <option value="" className="bg-slate-800 text-white">Walk-in Customer</option>
                            {customers.map(c => (
                              <option key={c.id} value={c.name} className="bg-slate-800 text-white">{c.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-3 pt-6 border-t border-white/5">
                        <div className="flex justify-between text-slate-400">
                          <span className="text-xs font-bold uppercase">Subtotal</span>
                          <span className="font-bold">₹{cartTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span className="text-xs font-bold uppercase">Tax (GST 0%)</span>
                          <span className="font-bold">₹0.00</span>
                        </div>
                        <div className="flex justify-between items-end pt-4 border-t border-white/5 mb-8">
                          <span className="text-sm font-black uppercase text-emerald-400">Total Payable</span>
                          <span className="text-3xl font-black text-white">₹{cartTotal.toFixed(2)}</span>
                        </div>
                        
                        <button 
                          onClick={handleProcessSale}
                          disabled={cart.length === 0}
                          className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/20 transition-all font-inter active:scale-95"
                        >
                          <FaCheckCircle className="text-xl" />
                          COMPETE TRANSACTION
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Section: Product Browser */}
              <div className="xl:col-span-12 order-3">
                <div className="card !p-0 overflow-hidden">
                  <div className="p-4 bg-white border-b border-slate-100 flex flex-col sm:flex-row items-center gap-4">
                    <h3 className="font-black text-slate-800 whitespace-nowrap">Product Selection</h3>
                    <div className="relative flex-1 w-full">
                      <FaMagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input 
                        type="text"
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5 pl-10 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <div className="w-full sm:w-48">
                      <select 
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                      >
                        <option value="">All Types</option>
                        <option value="Seeds">Seeds</option>
                        <option value="Fertilizers">Fertilizers</option>
                        <option value="Pesticides">Pesticides</option>
                        <option value="Tools">Tools</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[350px] overflow-y-auto custom-scrollbar bg-slate-50/30">
                    {filteredItems.map(p => (
                      <div 
                        key={p.id}
                        onClick={() => addToCart(p)}
                        className={`p-4 rounded-xl border group cursor-pointer transition-all hover:shadow-lg active:scale-95 ${
                          p.stock <= 0 
                            ? "bg-slate-50 border-slate-100 opacity-60 grayscale cursor-not-allowed" 
                            : "bg-white border-slate-100 hover:border-emerald-500/50 shadow-sm"
                        }`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[9px] font-black uppercase tracking-tight">
                            {p.category || "General"}
                          </span>
                          <span className={`text-[10px] font-bold ${p.stock <= 5 ? "text-red-500" : "text-emerald-500"}`}>
                            Stock: {p.stock}
                          </span>
                        </div>
                        <p className="font-black text-slate-800 group-hover:text-emerald-600 transition-colors uppercase leading-tight mb-1">{p.name}</p>
                        <p className="text-lg font-black text-slate-900">₹{p.salePrice}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Professional Stat Card (duplicated here for speed, though ideally reused from a common component)
function StatCard({ title, value, icon: Icon, color, trend }) {
  const gradientClasses = {
    purple: "from-purple-500 via-purple-600 to-indigo-700",
    emerald: "from-emerald-500 via-emerald-600 to-teal-700",
    blue: "from-blue-500 via-blue-600 to-indigo-700",
  };

  const shadowClasses = {
    purple: "shadow-purple-200/50 hover:shadow-purple-300/60",
    green: "shadow-emerald-200/50 hover:shadow-emerald-300/60",
    blue: "shadow-blue-200/50 hover:shadow-blue-300/60",
  };

  return (
    <div className={`relative p-6 rounded-2xl bg-gradient-to-br ${gradientClasses[color]} ${shadowClasses[color]} shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group h-full`}>
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-all duration-500" />
      <div className="relative z-10 flex items-start justify-between h-full">
        <div className="text-white">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80 mb-1">{title}</p>
          <p className="text-3xl font-black mb-2">{value}</p>
          <div className="mt-4 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-white/40 shadow-sm animate-pulse"></div>
            <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">Live Updates</span>
          </div>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-lg flex items-center justify-center border border-white/20 shadow-inner group-hover:rotate-6 transition-transform">
          <Icon className="text-white text-2xl" />
        </div>
      </div>
    </div>
  );
}
