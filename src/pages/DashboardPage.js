import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { 
  FaMoneyBillWave, 
  FaBox, 
  FaTriangleExclamation,
  FaUsers,
  FaTruck,
  FaArrowTrendUp
} from "react-icons/fa6";
import { FaShoppingCart, FaClock, FaTags, FaShoppingBag, FaSearch } from "react-icons/fa";

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalProfit: 0,
    totalExpenses: 0,
    totalOrders: 0,
    lowStockItems: 0,
    totalCustomers: 0,
    totalSuppliers: 0,
    pendingPayments: 0,
    totalProducts: 0,
    totalPurchases: 0,
  });

  const [recentSales, setRecentSales] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    if (!currentUser) return;

    // Real-time Products
    const qProducts = query(
      collection(db, "products"),
      where("userId", "==", currentUser.uid)
    );
    const unsubProducts = onSnapshot(qProducts, (snap) => {
      let lowStock = 0;
      snap.forEach((doc) => {
        const data = doc.data();
        if (data.stock <= (data.reorderLevel || 5)) lowStock++;
      });
      setStats((prev) => ({ 
        ...prev, 
        lowStockItems: lowStock,
        totalProducts: snap.size 
      }));
    });

    // Real-time Sales
    const qSales = query(
      collection(db, "sales"),
      where("userId", "==", currentUser.uid)
    );
    const unsubSales = onSnapshot(qSales, (snap) => {
      let totalRevenue = 0;
      let totalOrders = snap.size;
      let pendingPayments = 0;

      snap.forEach((doc) => {
        const data = doc.data();
        totalRevenue += Number(data.total || data.totalAmount || 0);
        if (data.paymentStatus === "Pending" || data.paymentStatus === "Partial") {
          pendingPayments++;
        }
      });

      setStats((prev) => ({ 
        ...prev, 
        totalRevenue, 
        totalOrders,
        pendingPayments 
      }));

      // Get recent sales
      const salesList = snap.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        .slice(0, 5);
      setRecentSales(salesList);
    });

    // Real-time Purchases
    const qPurchases = query(
      collection(db, "purchases"),
      where("userId", "==", currentUser.uid)
    );
    const unsubPurchases = onSnapshot(qPurchases, (snap) => {
      let totalPurchases = 0;
      snap.forEach((doc) => {
        totalPurchases += Number(doc.data().totalAmount || 0);
      });
      setStats((prev) => ({ 
        ...prev, 
        totalPurchases,
        totalProfit: prev.totalRevenue - totalPurchases - prev.totalExpenses 
      }));
    });

    // Real-time Expenses
    const qExpenses = query(
      collection(db, "expenses"),
      where("userId", "==", currentUser.uid)
    );
    const unsubExpenses = onSnapshot(qExpenses, (snap) => {
      let totalExpenses = 0;
      
      snap.forEach((doc) => {
        const data = doc.data();
        const amount = Number(data.amount || 0);
        totalExpenses += amount;
      });

      setStats((prev) => ({ 
        ...prev, 
        totalExpenses,
        totalProfit: prev.totalRevenue - prev.totalExpenses 
      }));
    });

    // Real-time Customers
    const qCustomers = query(
      collection(db, "customers"),
      where("userId", "==", currentUser.uid)
    );
    const unsubCustomers = onSnapshot(qCustomers, (snap) => {
      setStats((prev) => ({ ...prev, totalCustomers: snap.size }));
    });

    // Real-time Suppliers
    const qSuppliers = query(
      collection(db, "suppliers"),
      where("userId", "==", currentUser.uid)
    );
    const unsubSuppliers = onSnapshot(qSuppliers, (snap) => {
      setStats((prev) => ({ ...prev, totalSuppliers: snap.size }));
    });

    return () => {
      unsubProducts();
      unsubSales();
      unsubPurchases();
      unsubExpenses();
      unsubCustomers();
      unsubSuppliers();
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

  // Filter transactions based on search and status
  const filteredTransactions = recentSales.filter((sale) => {
    const matchesSearch = (sale.invoiceNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (sale.id || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "All" || sale.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="fixed inset-0 w-screen h-screen flex flex-col lg:flex-row bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative bg-gray-50/50">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 p-4 md:p-8 flex flex-col min-h-0">
          {/* Header */}
          <div className="mb-8 ">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
          <p className="text-gray-600">Welcome back! Here's what's happening with your store today.</p>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Revenue"
            value={`₹${stats.totalRevenue.toLocaleString()}`}
            icon={FaMoneyBillWave}
            color="green"
            trend="+12.5%"
          />
          <StatCard
            title="Total Purchases"
            value={`₹${stats.totalPurchases.toLocaleString()}`}
            icon={FaShoppingBag}
            color="blue"
            trend="+5.2%"
          />
          <StatCard
            title="Net Profit"
            value={`₹${stats.totalProfit.toLocaleString()}`}
            icon={FaArrowTrendUp}
            color="purple"
            trend="+8.2%"
          />
          <StatCard
            title="Low Stock"
            value={stats.lowStockItems}
            icon={FaTriangleExclamation}
            color="red"
            alert={stats.lowStockItems > 0}
          />
        </div>

        {/* Secondary Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <CompactStat title="Total Orders" value={stats.totalOrders} icon={FaShoppingCart} color="indigo" />
          <CompactStat title="Total Products" value={stats.totalProducts} icon={FaTags} color="blue" />
          <CompactStat title="Total Customers" value={stats.totalCustomers} icon={FaUsers} color="purple" />
          <CompactStat title="Total Suppliers" value={stats.totalSuppliers} icon={FaTruck} color="green" />
          <CompactStat title="Total Expenses" value={`₹${stats.totalExpenses.toLocaleString()}`} icon={FaMoneyBillWave} color="red" />
          <CompactStat title="Pending" value={stats.pendingPayments} icon={FaClock} color="orange" />
        </div>


        {/* Recent Sales Table */}
        <div className="card overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h3 className="text-xl font-black text-gray-800 flex items-center gap-2">
              <FaShoppingCart className="text-indigo-500" />
              Recent Transactions
            </h3>
            
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search Bar */}
              <div className="relative group">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Search invoice..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all w-full sm:w-64"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all cursor-pointer font-bold text-gray-700"
              >
                <option value="All">All Status</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Partial">Partial</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[220px] overflow-y-auto custom-scrollbar relative border border-gray-100 rounded-xl">
            <table className="w-full">
              <thead className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b-2 border-gray-50">
                <tr className="table-header">
                  <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Invoice</th>
                  <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Date</th>
                  <th className="px-6 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Amount</th>
                  <th className="px-6 py-5 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((sale) => (
                    <tr key={sale.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="font-black text-gray-900 mono text-sm tracking-tight">
                          {sale.invoiceNumber || `INV-${sale.id.slice(0, 6)}`}
                        </span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-gray-500 font-bold text-xs">
                        {sale.createdAt?.toDate?.()?.toLocaleDateString() || "-"}
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-right font-black text-gray-900 text-sm">
                        ₹{(sale.total || sale.totalAmount || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-center">
                        <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 ${
                          sale.paymentStatus === "Paid" 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100 shadow-sm shadow-emerald-100" 
                            : sale.paymentStatus === "Pending"
                            ? "bg-amber-50 text-amber-700 border-amber-100 shadow-sm shadow-amber-100"
                            : "bg-gray-50 text-gray-600 border-gray-100"
                        }`}>
                          {sale.paymentStatus || "Completed"}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-20 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center border-2 border-dashed border-gray-200">
                          <FaBox className="text-2xl text-gray-200" />
                        </div>
                        <div className="space-y-1">
                          <p className="font-black uppercase tracking-[0.2em] text-xs text-gray-500">No Records Found</p>
                          <p className="text-[10px] font-bold">Try adjusting your filters or search term</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

// Professional Stat Card with Full Color Gradients
function StatCard({ title, value, icon: Icon, color, trend, alert }) {
  const gradientClasses = {
    green: "from-emerald-500 via-emerald-600 to-teal-700",
    blue: "from-blue-500 via-blue-600 to-indigo-700",
    purple: "from-purple-500 via-purple-600 to-fuchsia-700",
    red: "from-red-500 via-red-600 to-rose-700",
  };

  const shadowClasses = {
    green: "shadow-emerald-200/50 hover:shadow-emerald-300/60",
    blue: "shadow-blue-200/50 hover:shadow-blue-300/60",
    purple: "shadow-purple-200/50 hover:shadow-purple-300/60",
    red: "shadow-red-200/50 hover:shadow-red-300/60",
  };

  return (
    <div className={`relative p-6 rounded-2xl bg-gradient-to-br ${gradientClasses[color]} ${shadowClasses[color]} shadow-xl hover:-translate-y-2 transition-all duration-300 overflow-hidden group ${alert ? "ring-4 ring-white/30 ring-offset-2 ring-offset-red-600" : ""}`}>
      {/* Decorative glass effect */}
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
      <div className="absolute -left-4 -bottom-4 w-24 h-24 bg-black/5 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
      
      <div className="relative z-10 flex items-start justify-between">
        <div className="flex-1 text-white">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80 mb-1">{title}</p>
          <p className="text-3xl font-black mb-2">{value}</p>
          {trend && (
            <div className="flex items-center gap-1.5">
              <div className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-black text-white flex items-center gap-0.5 border border-white/20">
                <FaArrowTrendUp className="text-[8px]" /> {trend}
              </div>
              <span className="text-[10px] text-white/60 font-bold">vs last week</span>
            </div>
          )}
          {alert && (
            <div className="px-2 py-0.5 rounded-full bg-white text-[10px] font-black text-red-600 inline-flex items-center gap-1 animate-bounce">
              <FaTriangleExclamation /> CRITICAL LEVEL
            </div>
          )}
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-lg flex items-center justify-center border border-white/20 shadow-inner group-hover:rotate-6 transition-transform duration-300">
          <Icon className="text-white text-2xl" />
        </div>
      </div>
    </div>
  );
}

// Compact Stat Item with Vibrant Tints
function CompactStat({ title, value, icon: Icon, color }) {
  const colorMap = {
    blue: "text-blue-600 bg-blue-50 border-blue-100 shadow-blue-100/50",
    indigo: "text-indigo-600 bg-indigo-50 border-indigo-100 shadow-indigo-100/50",
    red: "text-red-600 bg-red-50 border-red-100 shadow-red-100/50",
    orange: "text-orange-600 bg-orange-50 border-orange-100 shadow-orange-100/50",
    green: "text-emerald-600 bg-emerald-50 border-emerald-100 shadow-emerald-100/50",
    purple: "text-purple-600 bg-purple-50 border-purple-100 shadow-purple-100/50",
  };

  return (
    <div className={`bg-white rounded-2xl p-4 border border-gray-100 hover:border-gray-200 transition-all hover:shadow-xl group hover:-translate-y-1 duration-300`}>
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl ${colorMap[color]} border-2 flex items-center justify-center shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
          <Icon className="text-xl" />
        </div>
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">{title}</p>
          <p className="text-xl font-black text-gray-900 leading-tight">{value}</p>
        </div>
      </div>
    </div>
  );
}
