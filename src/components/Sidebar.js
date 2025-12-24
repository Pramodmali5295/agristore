import { 
  FaHouse, 
  FaBoxesStacked, 
  FaCartShopping, 
  FaBagShopping, 
  FaTruckFast, 
  FaUsersGear, 
  FaMoneyBillTrendUp, 
  FaChartPie, 
  FaFileLines, 
  FaStore,
  FaArrowRightFromBracket
} from "react-icons/fa6";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, currentUser } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (err) {
      console.error("Failed to log out", err);
    }
  };

  const links = [
    { name: "Dashboard", path: "/", icon: FaHouse },
    { name: "Products", path: "/products", icon: FaBoxesStacked },
    { name: "Sales", path: "/sales", icon: FaCartShopping },
    { name: "Purchases", path: "/purchases", icon: FaBagShopping },
    { name: "Customers", path: "/customers", icon: FaUsersGear },
    { name: "Suppliers", path: "/suppliers", icon: FaTruckFast },
    { name: "Expenses", path: "/expenses", icon: FaMoneyBillTrendUp },
    { name: "Profit & Loss", path: "/profit-loss", icon: FaChartPie },
    { name: "Reports", path: "/reports", icon: FaFileLines },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <div className={`
        w-64 bg-[#0f172a] h-screen fixed lg:sticky top-0 p-4 shadow-2xl flex flex-col border-r border-white/5 overflow-hidden z-50 transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        {/* Logo Section */}
        <div className="flex items-center justify-between lg:justify-start gap-4 mb-2 px-2 py-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20 rotate-3 group-hover:rotate-0 transition-transform duration-300">
              <FaStore className="text-white text-2xl" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Agri<span className="text-emerald-500">Store</span></h2>
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Management</p>
            </div>
          </div>
          
          {/* Mobile Close Button */}
          <button 
            onClick={onClose}
            className="lg:hidden p-2 text-slate-400 hover:text-white"
          >
            <FaArrowRightFromBracket className="rotate-180" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 flex flex-col gap-1.5 overflow-hidden">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`group flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 relative ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-500/10 to-emerald-500/5 text-emerald-400 font-bold"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {/* Active Indicator */}
                {isActive && (
                  <div className="absolute left-0 w-1 h-6 bg-emerald-500 rounded-r-full shadow-lg shadow-emerald-500/50" />
                )}
                
                <Icon className={`text-xl transition-transform duration-300 group-hover:scale-110 ${isActive ? "text-emerald-500" : "group-hover:text-emerald-400"}`} />
                <span className="text-sm tracking-wide">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User & Logout Section */}
        <div className="mt-auto pt-4 border-t border-white/5 space-y-2">
          {/* {currentUser && (
            <div className="px-4 py-3 flex items-center gap-3 bg-white/5 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-colors group">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xs border border-emerald-500/20 group-hover:scale-110 transition-transform">
                {currentUser.email[0].toUpperCase()}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-white text-xs font-bold truncate">
                  {currentUser.email}
                </p>
                <p className="text-slate-500 text-[10px]">
                  Active Session
                </p>
              </div>
            </div>
          )} */}
          
          <button
            onClick={handleLogout}
            className="group flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 w-full text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            <FaArrowRightFromBracket className="text-xl transition-transform duration-300 group-hover:translate-x-1" />
            <span className="text-sm tracking-wide font-medium">Logout</span>
          </button>
        </div>
      </div>
    </>
  );
}
