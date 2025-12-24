import { FaBars, FaStore } from "react-icons/fa6";

export default function Navbar({ onMenuClick }) {
  return (
    <nav className="lg:hidden bg-[#0f172a] border-b border-white/5 p-4 sticky top-0 z-30 flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/10">
          <FaStore className="text-white text-xl" />
        </div>
        <h2 className="text-lg font-black text-white tracking-tight">Agri<span className="text-emerald-500">Store</span></h2>
      </div>

      <button 
        onClick={onMenuClick}
        className="p-2 text-slate-400 hover:text-white transition-colors"
      >
        <FaBars className="text-xl" />
      </button>
    </nav>
  );
}
