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
  FaUsersGear, 
  FaPenToSquare, 
  FaTrashCan, 
  FaPlus,
  FaMagnifyingGlass,
  FaArrowLeftLong,
  FaArrowTrendUp
} from "react-icons/fa6";

export default function CustomersPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, "customers"),
      where("userId", "==", currentUser.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setCustomers(list);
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
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^\d{10}$/;

    if (!name.trim()) {
      alert("Customer Name is required");
      return;
    }
    if (!phoneRegex.test(phone)) {
      alert("Valid 10-digit Phone Number is required");
      return;
    }
    if (email && !emailRegex.test(email)) {
      alert("Please enter a valid email address");
      return;
    }

    const data = {
      name,
      phone,
      email,
      address,
      notes,
      userId: currentUser.uid,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editId) {
        await updateDoc(doc(db, "customers", editId), data);
        setEditId(null);
      } else {
        await addDoc(collection(db, "customers"), { 
          ...data, 
          createdAt: serverTimestamp() 
        });
      }
      resetForm();
      setShowForm(false);
    } catch (error) {
      alert("Error saving customer: " + error.message);
    }
  };

  const handleEdit = (customer) => {
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email || "");
    setAddress(customer.address || "");
    setNotes(customer.notes || "");
    setEditId(customer.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await deleteDoc(doc(db, "customers", id));
    }
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNotes("");
    setEditId(null);
  };

  const filteredCustomers = customers.filter(c => 
    (c.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (c.phone || "").includes(searchTerm)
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
                {showForm ? (editId ? "Edit Customer" : "Add New Customer") : "Customer Directory"}
              </h1>
              <p className="text-gray-600">
                {showForm ? "Update or add new customer relationship details" : "Manage your customer base and contact information"}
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
                  Add Customer
                </>
              )}
            </button>
          </div>

          {showForm ? (
            <div className="card animate-fadeIn">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Customer Name</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <textarea
                    className="input-field"
                    placeholder="Full Address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows="2"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    className="input-field"
                    placeholder="Internal relationship notes..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows="2"
                  />
                </div>
                <div className="md:col-span-2 pt-4 border-t border-gray-100 flex gap-4">
                  <button type="submit" className="btn-primary">
                    {editId ? "Update Customer" : "Save Customer"}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Customers" value={customers.length} icon={FaUsersGear} color="blue" />
                <StatCard title="Active Accounts" value={customers.length} icon={FaArrowTrendUp} color="emerald" />
                <StatCard title="New This Month" value="0" icon={FaPlus} color="purple" />
              </div>

              {/* Search */}
              <div className="card mb-6">
                <div className="relative">
                  <FaMagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    className="input-field pl-10"
                    placeholder="Search by name or phone..."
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
                        <th className="px-4 py-3 text-left">Customer Name</th>
                        <th className="px-4 py-3 text-left">Contact Info</th>
                        <th className="px-4 py-3 text-left">Address</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.map((c) => (
                        <tr key={c.id} className="table-row">
                          <td className="px-4 py-3 font-bold text-gray-900">{c.name}</td>
                          <td className="px-4 py-3">
                            <p className="text-sm font-medium text-gray-800">{c.phone}</p>
                            <p className="text-xs text-gray-500">{c.email || "-"}</p>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 truncate max-w-xs">{c.address || "-"}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => handleEdit(c)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><FaPenToSquare /></button>
                              <button onClick={() => handleDelete(c.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><FaTrashCan /></button>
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
    blue: "from-blue-500 via-blue-600 to-indigo-700",
    emerald: "from-emerald-500 via-emerald-600 to-teal-700",
    purple: "from-purple-500 via-purple-600 to-indigo-700"
  };

  const shadows = {
    blue: "shadow-blue-200/50 hover:shadow-blue-300/60",
    emerald: "shadow-emerald-200/50 hover:shadow-emerald-300/60",
    purple: "shadow-purple-200/50 hover:shadow-purple-300/60"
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
