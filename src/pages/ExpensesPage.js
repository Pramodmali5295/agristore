import { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  query,
  where
} from "firebase/firestore";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { 
  FaMoneyBillTrendUp, 
  FaPenToSquare, 
  FaTrashCan, 
  FaPlus,
  FaMagnifyingGlass,
  FaArrowLeftLong,
  FaArrowTrendUp
} from "react-icons/fa6";

export default function ExpensesPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Form states
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Utility");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, "expenses"),
      where("userId", "==", currentUser.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setExpenses(list);
    });
    return () => unsub();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!title.trim()) {
      alert("Expense Title is required");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert("Valid amount is required");
      return;
    }

    const data = {
      title,
      amount: Number(amount),
      category,
      date,
      notes,
      receiptUrl: receiptFile ? receiptFile.name : "",
      paymentMethod,
      userId: currentUser.uid,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editId) {
        await updateDoc(doc(db, "expenses", editId), data);
        setEditId(null);
      } else {
        await addDoc(collection(db, "expenses"), { 
          ...data, 
          createdAt: serverTimestamp() 
        });
      }
      resetForm();
      setShowForm(false);
    } catch (error) {
      alert("Error saving expense: " + error.message);
    }
  };

  const handleEdit = (expense) => {
    setTitle(expense.title);
    setAmount(expense.amount);
    setCategory(expense.category);
    setDate(expense.date);
    setNotes(expense.notes || "");
    setPaymentMethod(expense.paymentMethod || "Cash");
    // receiptFile cannot be restored from URL; user can re-upload if needed
    setEditId(expense.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await deleteDoc(doc(db, "expenses", id));
    }
  };

  const resetForm = () => {
    setTitle("");
    setAmount("");
    setCategory("Utility");
    setDate(new Date().toISOString().split('T')[0]);
    setNotes("");
    setReceiptFile(null);
    setPaymentMethod("Cash");
    setEditId(null);
  };

  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const filteredExpenses = expenses.filter(e => 
    (e.title?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (e.category?.toLowerCase() || "").includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {showForm ? (editId ? "Edit Expense" : "Log New Expense") : "Expense Registry"}
              </h1>
              <p className="text-gray-600">
                {showForm ? "Track and categorize your business expenditures" : "Monitor all business costs and overhead expenses"}
              </p>
            </div>
            <button
              onClick={() => {
                if (showForm) {
                  resetForm();
                  setShowForm(false);
                } else {
                  resetForm();
                  setShowForm(true);
                }
              }}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-medium shadow-md ${
                showForm 
                  ? "bg-blue-600 hover:bg-blue-700 text-white" 
                  : "bg-primary-600 hover:bg-primary-700 text-white"
              }`}
            >
              {showForm ? (
                <>
                  <FaArrowLeftLong />
                  Back to List
                </>
              ) : (
                <>
                  <FaPlus />
                  Add Expense
                </>
              )}
            </button>
          </div>

          {showForm ? (
            <div className="card animate-fadeIn">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Expense Title</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g., Monthly Rent, Electricity"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Amount (₹)</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Utility">Utility</option>
                    <option value="Rent">Rent</option>
                    <option value="Salaries">Salaries</option>
                    <option value="Transport">Transport</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                  <select className="input-field" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Receipt Upload</label>
                  <input
                    type="file"
                    className="input-field"
                    onChange={(e) => setReceiptFile(e.target.files[0])}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    className="input-field"
                    placeholder="Additional details..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows="2"
                  />
                </div>
                <div className="md:col-span-2 pt-4 border-t border-gray-100 flex gap-4">
                  <button type="submit" className="btn-primary">
                    {editId ? "Update Expense" : "Record Expense"}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Monthly Cost" value={`₹${totalExpenses.toLocaleString()}`} icon={FaMoneyBillTrendUp} color="emerald" />
                <StatCard title="Pending Bills" value="0" icon={FaPlus} color="amber" />
                <StatCard title="Avg. Daily Cost" value={`₹${(totalExpenses / 30).toFixed(0)}`} icon={FaArrowTrendUp} color="blue" />
              </div>

              {/* Search */}
              <div className="card mb-6">
                <div className="relative">
                  <FaMagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    className="input-field pl-10"
                    placeholder="Search by title or category..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {/* Table */}
              <div className="card !p-0 overflow-hidden">
                <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[220px]">
                  <table className="w-full relative">
                    <thead className="sticky top-0 z-10 bg-gray-50">
                      <tr className="table-header">
                        <th className="px-4 py-3 text-left">Expense Detail</th>
                        <th className="px-4 py-3 text-left">Category</th>
                        <th className="px-4 py-3 text-left">Date</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredExpenses.map((ex) => (
                        <tr key={ex.id} className="table-row">
                          <td className="px-4 py-3">
                            <p className="font-bold text-gray-900">{ex.title}</p>
                            <p className="text-xs text-gray-500">{ex.notes || "No notes"}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-slate-50 text-slate-600 rounded text-[10px] font-black uppercase border border-slate-100">
                              {ex.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{ex.date}</td>
                          <td className="px-4 py-3 text-right font-black text-red-600 font-inter">₹{ex.amount?.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => handleEdit(ex)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><FaPenToSquare /></button>
                              <button onClick={() => handleDelete(ex.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><FaTrashCan /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Professional Stat Card
function StatCard({ title, value, icon: Icon, color, trend }) {
  const gradients = {
    emerald: "from-emerald-500 via-emerald-600 to-teal-700",
    amber: "from-amber-400 via-amber-500 to-orange-600",
    blue: "from-blue-500 via-blue-600 to-indigo-700"
  };

  const shadows = {
    emerald: "shadow-emerald-200/50 hover:shadow-emerald-300/60",
    amber: "shadow-amber-200/50 hover:shadow-amber-300/60",
    blue: "shadow-blue-200/50 hover:shadow-blue-300/60"
  };

  return (
    <div className={`p-6 rounded-2xl bg-gradient-to-br ${gradients[color]} ${shadows[color]} shadow-xl text-white relative overflow-hidden group hover:-translate-y-1 transition-all h-full`}>
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl transition-transform group-hover:scale-125" />
      <div className="relative z-10 flex justify-between items-start h-full">
        <div className="flex-1">
          <p className="text-[10px] uppercase font-black tracking-widest text-white/70 mb-1">{title}</p>
          <p className="text-3xl font-black mb-2">{value}</p>
          {trend ? (
            <div className="flex items-center gap-1.5">
              <div className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-black text-white flex items-center gap-0.5 border border-white/20">
                <FaArrowTrendUp className="text-[8px]" /> {trend}
              </div>
              <span className="text-[10px] text-white/60 font-bold">vs last week</span>
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white/40 shadow-sm animate-pulse"></div>
              <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">Live Updates</span>
            </div>
          )}
        </div>
        <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20">
          <Icon className="text-2xl" />
        </div>
      </div>
    </div>
  );
}
