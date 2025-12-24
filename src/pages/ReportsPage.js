import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { 
  FaChartPie, 
  FaFileLines, 
  FaArrowTrendUp,
  FaMoneyBillTrendUp,
  FaCartShopping,
  FaBagShopping,
  FaDownload
} from "react-icons/fa6";

export default function ReportsPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [expenses, setExpenses] = useState([]);
  
  const [stats, setStats] = useState({
    totalRevenue: 0,
    grossProfit: 0,
    totalExpenses: 0,
    netProfit: 0
  });

  useEffect(() => {
    if (!currentUser) return;

    const qSales = query(collection(db, "sales"), where("userId", "==", currentUser.uid));
    const unsubSales = onSnapshot(qSales, (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSales(list);
    });

    const qPurchases = query(collection(db, "purchases"), where("userId", "==", currentUser.uid));
    const unsubPurchases = onSnapshot(qPurchases, (snap) => {
      setPurchases(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qExpenses = query(collection(db, "expenses"), where("userId", "==", currentUser.uid));
    const unsubExpenses = onSnapshot(qExpenses, (snap) => {
      setExpenses(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubSales();
      unsubPurchases();
      unsubExpenses();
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

  useEffect(() => {
    const revenue = sales.reduce((sum, s) => sum + (s.total || 0), 0);
    const purchaseCost = purchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
    const totalEx = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    setStats({
      totalRevenue: revenue,
      grossProfit: revenue - purchaseCost,
      totalExpenses: totalEx,
      netProfit: (revenue - purchaseCost) - totalEx
    });
  }, [sales, purchases, expenses]);

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2 font-inter tracking-tight">Business Intelligence</h1>
              <p className="text-gray-600 font-medium">Detailed financial insights and performance tracking</p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-6 py-3 bg-white border border-slate-200 rounded-2xl flex items-center gap-2 hover:bg-slate-50 transition-all font-bold text-slate-700 shadow-sm"
            >
              <FaDownload className="text-slate-400" />
              Export Report
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <StatCard title="Total Revenue" value={`₹${stats.totalRevenue.toLocaleString()}`} icon={FaCartShopping} color="blue" />
            <StatCard title="Gross Profit" value={`₹${stats.grossProfit.toLocaleString()}`} icon={FaArrowTrendUp} color="green" />
            <StatCard title="Total Expenses" value={`₹${stats.totalExpenses.toLocaleString()}`} icon={FaBagShopping} color="red" />
            <StatCard title="Net Profit" value={`₹${stats.netProfit.toLocaleString()}`} icon={FaMoneyBillTrendUp} color="purple" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Sales Summary */}
            <div className="card !p-0 overflow-hidden group">
              <div className="p-6 bg-white border-b border-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Recent Sales Activity</h3>
                  <p className="text-xs font-bold text-slate-400">Your latest 5 transactions</p>
                </div>
                <FaFileLines className="text-slate-200 text-3xl transition-transform group-hover:rotate-12" />
              </div>
              <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[220px]">
                <table className="w-full relative">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-slate-50">
                      <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Invoice</th>
                      <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Customer</th>
                      <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {sales.slice(0, 5).map(s => (
                      <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-700 text-sm">{s.invoiceNumber}</td>
                        <td className="px-6 py-4 text-slate-500 font-medium text-sm">{s.customerName}</td>
                        <td className="px-6 py-4 text-right font-black text-slate-900 text-sm">₹{s.total?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Expense Breakdown */}
            <div className="card !p-0 overflow-hidden group">
              <div className="p-6 bg-white border-b border-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Top Expenditures</h3>
                  <p className="text-xs font-bold text-slate-400">Review your highest costs</p>
                </div>
                <FaChartPie className="text-slate-200 text-4xl transition-transform group-hover:scale-110" />
              </div>
              <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar max-h-[300px]">
                {expenses.slice(0, 4).map((e, idx) => (
                  <div key={e.id} className="relative">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-slate-700 uppercase">{e.title}</span>
                      <span className="text-sm font-black text-slate-900">₹{e.amount?.toLocaleString()}</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full bg-gradient-to-r ${idx === 0 ? "from-red-500 to-rose-600" : "from-slate-400 to-slate-500"} rounded-full`}
                        style={{ width: `${Math.min((e.amount / stats.totalExpenses) * 100, 100) || 0}%` }}
                      />
                    </div>
                  </div>
                ))}
                {expenses.length === 0 && (
                  <div className="text-center py-10">
                    <p className="text-slate-400 font-bold italic">No expenses recorded yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Professional Stat Card (reused logic)
function StatCard({ title, value, icon: Icon, color }) {
  const gradients = {
    blue: "from-blue-600 via-blue-700 to-indigo-900",
    green: "from-emerald-500 via-emerald-600 to-teal-800",
    red: "from-rose-500 via-rose-600 to-red-800",
    purple: "from-purple-600 via-violet-700 to-indigo-900"
  };

  return (
    <div className={`p-6 rounded-2xl bg-gradient-to-br ${gradients[color]} shadow-xl text-white relative overflow-hidden group hover:-translate-y-2 transition-all duration-300`}>
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
      <div className="relative z-10 flex justify-between items-start">
        <div>
          <p className="text-[10px] uppercase font-black tracking-[0.2em] text-white/70 mb-1">{title}</p>
          <p className="text-3xl font-black tracking-tight">{value}</p>
          <div className="mt-4 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-white/40 animate-pulse shadow-sm" />
            <span className="text-[9px] font-black uppercase text-white/50 tracking-widest">Real-time Data</span>
          </div>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner group-hover:rotate-6 transition-transform">
          <Icon className="text-white text-3xl" />
        </div>
      </div>
    </div>
  );
}
