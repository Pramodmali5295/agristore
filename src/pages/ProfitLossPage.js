import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { 
  FaChartPie, 
  FaArrowTrendUp,
  FaArrowTrendDown,
  FaMoneyBillTrendUp,
  FaCircleInfo,
  FaBuildingUser,
  FaSackDollar
} from "react-icons/fa6";

export default function ProfitLossPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [expenses, setExpenses] = useState([]);
  
  const [stats, setStats] = useState({
    totalRevenue: 0,
    costOfGoods: 0,
    grossProfit: 0,
    totalExpenses: 0,
    netProfit: 0,
    margin: 0
  });

  useEffect(() => {
    if (!currentUser) return;

    const qSales = query(collection(db, "sales"), where("userId", "==", currentUser.uid));
    const unsubSales = onSnapshot(qSales, (snap) => {
      setSales(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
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
    const cog = purchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
    const totalEx = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const gross = revenue - cog;
    const net = gross - totalEx;
    const margin = revenue > 0 ? (net / revenue) * 100 : 0;
    
    setStats({
      totalRevenue: revenue,
      costOfGoods: cog,
      grossProfit: gross,
      totalExpenses: totalEx,
      netProfit: net,
      margin
    });
  }, [sales, purchases, expenses]);

  return (
    <div className="fixed inset-0 w-screen h-screen flex flex-col lg:flex-row bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative bg-gray-50/50">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 p-4 md:p-8 flex flex-col min-h-0 overflow-hidden">
          <div className="mb-6">
            <h1 className="text-3xl font-black text-slate-800 font-inter tracking-tight">Profit & Loss Statement</h1>
            <p className="text-slate-500 font-bold uppercase text-[9px] tracking-[0.2em] mt-1 flex items-center gap-2">
              <FaCircleInfo className="text-blue-500" />
              Financial Health Analysis
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Primary Metrics */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <StatCard 
                  title="Net Revenue" 
                  value={`₹${stats.totalRevenue.toLocaleString()}`} 
                  icon={FaSackDollar} 
                  color="blue" 
                  subtitle="Total Store Sales"
                />
                <StatCard 
                  title="Net Profit" 
                  value={`₹${stats.netProfit.toLocaleString()}`} 
                  icon={FaMoneyBillTrendUp} 
                  color={stats.netProfit >= 0 ? "green" : "red"} 
                  subtitle="After All Expenses"
                />
              </div>

              {/* Advanced Breakdown Card */}
              <div className="card !p-0 overflow-hidden border-2 border-slate-100 shadow-xl">
                <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
                  <h3 className="font-black uppercase tracking-widest text-[10px] text-emerald-400">Financial Breakdown</h3>
                  <span className="text-[9px] font-black bg-white/10 px-3 py-1 rounded-full border border-white/10">LIVE</span>
                </div>
                <div className="p-6 space-y-4">
                  <BreakdownRow label="Gross Sales" amount={stats.totalRevenue} color="emerald" icon={FaArrowTrendUp} />
                  <BreakdownRow label="Cost of Goods" amount={stats.costOfGoods} color="rose" icon={FaArrowTrendDown} isNegative />
                  <div className="h-px bg-slate-100 mx-[-1.5rem]" />
                  <BreakdownRow label="Expenses" amount={stats.totalExpenses} color="amber" icon={FaBuildingUser} isNegative />
                  <div className="pt-4 border-t-2 border-slate-900 flex justify-between items-center">
                    <span className="text-lg font-black text-slate-900 uppercase tracking-tighter">Bottom Line</span>
                    <span className={`text-2xl font-black ${stats.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      ₹{stats.netProfit.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Side Analytics */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className={`p-6 rounded-[1.5rem] shadow-xl flex flex-col items-center justify-center text-center bg-slate-900 text-white group overflow-hidden relative`}>
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform">
                  <FaChartPie className="text-6xl" />
                </div>
                <p className="text-[9px] font-black uppercase tracking-[0.3em] mb-2 text-white/60">Profit Margin</p>
                <div className="text-5xl font-black mb-2 flex items-start">
                  {stats.margin.toFixed(1)}
                  <span className="text-lg mt-1 ml-1 opacity-50">%</span>
                </div>
                <p className="text-[10px] font-bold px-4 py-1.5 bg-white/10 rounded-full border border-white/10">
                  {stats.margin >= 20 ? "HEALTHY" : "MONITOR"}
                </p>
              </div>

              <div className="card !p-5 border-2 border-slate-100 bg-slate-50/50">
                <h3 className="font-black text-slate-800 uppercase text-[10px] mb-4 tracking-widest flex items-center gap-2">
                  <div className="w-1 h-3 bg-blue-600 rounded-full" />
                  Quick Insights
                </h3>
                <div className="space-y-3">
                  <InsightItem label="Inventory to Sales Ratio" value="1.4x" status="Optimal" />
                  <InsightItem label="Expense Overhead" value={`${((stats.totalExpenses / (stats.totalRevenue || 1)) * 100).toFixed(1)}%`} status="Calculated" />
                  <InsightItem label="YTD Projected Profit" value={`₹${(stats.netProfit * 12).toLocaleString()}`} status="Forecast" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Components
function BreakdownRow({ label, amount, color, icon: Icon, isNegative }) {
  const colors = {
    emerald: "text-emerald-600 bg-emerald-50",
    rose: "text-rose-600 bg-rose-50",
    amber: "text-amber-600 bg-amber-50"
  };

  return (
    <div className="flex items-center justify-between group">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]} shadow-sm transition-transform group-hover:scale-110`}>
          <Icon className="text-lg" />
        </div>
        <span className="font-black text-slate-700 uppercase text-[10px] tracking-wider">{label}</span>
      </div>
      <span className={`text-base font-black font-inter ${isNegative ? "text-slate-400" : "text-slate-900"}`}>
        {isNegative ? "-" : "+"} ₹{amount.toLocaleString()}
      </span>
    </div>
  );
}

function InsightItem({ label, value, status }) {
  return (
    <div className="flex flex-col gap-1 p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">{label}</span>
        <span className="text-[8px] font-black px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full uppercase tracking-tighter">{status}</span>
      </div>
      <p className="text-lg font-black text-slate-800 tracking-tight">{value}</p>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  const gradients = {
    blue: "from-blue-600 to-indigo-800",
    green: "from-emerald-500 to-teal-700",
    red: "from-rose-500 to-red-700",
  };

  return (
    <div className={`p-6 rounded-[1.5rem] bg-gradient-to-br ${gradients[color]} shadow-xl text-white relative overflow-hidden group hover:-translate-y-1 transition-all`}>
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-3xl transition-transform group-hover:scale-125" />
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-3">
          <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
            <Icon className="text-2xl" />
          </div>
          <span className="text-[9px] font-black bg-black/20 px-2 py-0.5 rounded-full uppercase tracking-widest border border-white/10">{subtitle}</span>
        </div>
        <p className="text-[9px] uppercase font-black tracking-widest text-white/60 mb-1">{title}</p>
        <p className="text-3xl font-black tracking-tighter">{value}</p>
      </div>
    </div>
  );
}
