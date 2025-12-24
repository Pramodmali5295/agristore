import { useEffect, useState } from "react";
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  query, 
  where,
  doc,
  deleteDoc,
  updateDoc
} from "firebase/firestore";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { 
  FaBagShopping,  
  FaBoxesStacked,
  FaPlus,
  FaMagnifyingGlass,
  FaArrowLeftLong,
  FaTrashCan,
  FaClockRotateLeft,
  FaArrowTrendUp
} from "react-icons/fa6";

export default function PurchasesPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [filteredPurchases, setFilteredPurchases] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Form states
  const [productId, setProductId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("Pending");
  const [notes, setNotes] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [stats, setStats] = useState({
    totalAmount: 0,
    totalCount: 0,
    pendingDeliveries: 0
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

    const qSuppliers = query(
      collection(db, "suppliers"),
      where("userId", "==", currentUser.uid)
    );
    const unsubSuppliers = onSnapshot(qSuppliers, (snap) => {
      setSuppliers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const qPurchases = query(
      collection(db, "purchases"),
      where("userId", "==", currentUser.uid)
    );
    const unsubPurchases = onSnapshot(qPurchases, (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPurchases(list);
      setFilteredPurchases(list);
      calculateStats(list);
    });

    return () => {
      unsubProducts();
      unsubSuppliers();
      unsubPurchases();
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
    const filtered = purchases.filter(p => 
      (p.productName?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (p.supplierName?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (p.poNumber?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    );
    setFilteredPurchases(filtered);
  }, [searchTerm, purchases]);

  const calculateStats = (list) => {
    const totalAmount = list.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
    setStats({
      totalAmount,
      totalCount: list.length,
      pendingDeliveries: list.filter(p => !p.received).length
    });
  };

  const handleAddPurchase = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!productId) {
      alert("Please select a product");
      return;
    }
    if (!supplierId) {
      alert("Please select a supplier");
      return;
    }
    if (!quantity || Number(quantity) <= 0) {
      alert("Please enter a valid quantity");
      return;
    }
    if (!purchasePrice || Number(purchasePrice) <= 0) {
      alert("Please enter a valid purchase price");
      return;
    }

    const product = products.find(p => p.id === productId);
    const supplier = suppliers.find(s => s.id === supplierId);

    const purchaseData = {
      userId: currentUser.uid,
      productId,
      productName: product.name,
      supplierId,
      supplierName: supplier.name,
      quantity: Number(quantity),
      purchasePrice: Number(purchasePrice),
      totalAmount: Number(quantity) * Number(purchasePrice),
      poNumber: `PO-${Date.now().toString().slice(-6)}`,
      received: false,
      deliveryDate: deliveryDate || null,
      paymentStatus,
      notes,
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, "purchases"), purchaseData);
      
      // Update product stock and purchase price
      const productRef = doc(db, "products", productId);
      await updateDoc(productRef, {
        stock: Number(product.stock) + Number(quantity),
        purchasePrice: Number(purchasePrice)
      });

      setShowForm(false);
      resetForm();
    } catch (error) {
      alert("Error adding purchase: " + error.message);
    }
  };

  const resetForm = () => {
    setProductId("");
    setSupplierId("");
    setQuantity("");
    setPurchasePrice("");
    setDeliveryDate("");
    setPaymentStatus("Pending");
    setNotes("");
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await deleteDoc(doc(db, "purchases", id));
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col lg:flex-row bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {showForm ? "New Purchase Order" : "Purchases & Procurement"}
              </h1>
              <p className="text-gray-600">
                {showForm ? "Create a new PO to restock your inventory" : "Manage stock purchases and supplier inventory"}
              </p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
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
                  New Purchase
                </>
              )}
            </button>
          </div>

          {showForm ? (
            /* Form View */
            <div className="card animate-fadeIn">
              <form onSubmit={handleAddPurchase} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Product</label>
                  <select 
                    className="input-field"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    required
                  >
                    <option value="">Select Product</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock} {p.unit})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Supplier</label>
                  <select 
                    className="input-field"
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    required
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                  <input 
                    type="number"
                    className="input-field"
                    placeholder="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Purchase Price (per unit)</label>
                  <input 
                    type="number"
                    className="input-field"
                    placeholder="₹ 0.00"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payment Status</label>
                  <select className="input-field" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    className="input-field"
                    rows="3"
                    placeholder="Additional notes..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div className="md:col-span-2 pt-4 border-t border-gray-100 flex gap-4">
                  <button type="submit" className="btn-primary">Create Purchase Order</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          ) : (
            <>
              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Procurement" value={`₹${stats.totalAmount.toLocaleString()}`} icon={FaBagShopping} color="blue" />
                <StatCard title="Purchase Orders" value={stats.totalCount} icon={FaClockRotateLeft} color="purple" />
                <StatCard title="Total Inventory Value" value={`₹${stats.totalAmount.toLocaleString()}`} icon={FaArrowTrendUp} color="emerald" />
              </div>

              {/* Search */}
              <div className="card mb-6">
                <div className="relative">
                  <FaMagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input 
                    type="text"
                    className="input-field pl-10"
                    placeholder="Search by Product, Supplier or PO#..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {/* Table */}
              <div className="card !p-0 overflow-hidden animate-fadeIn">
                <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[220px]">
                  <table className="w-full relative">
                    <thead className="sticky top-0 z-10 bg-gray-50">
                      <tr className="table-header">
                        <th className="px-4 py-3 text-left">PO Number</th>
                        <th className="px-4 py-3 text-left">Product</th>
                        <th className="px-4 py-3 text-left">Supplier</th>
                        <th className="px-4 py-3 text-center">Qty</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPurchases.map((p) => (
                        <tr key={p.id} className="table-row">
                          <td className="px-4 py-3 font-medium text-gray-900">{p.poNumber}</td>
                          <td className="px-4 py-3 text-gray-600">{p.productName}</td>
                          <td className="px-4 py-3 text-gray-600 font-bold">{p.supplierName}</td>
                          <td className="px-4 py-3 text-center text-gray-600">{p.quantity}</td>
                          <td className="px-4 py-3 text-right font-black text-slate-800">₹{p.totalAmount?.toFixed(2)}</td>
                          <td className="px-4 py-3 text-center">
                            <button 
                              onClick={() => handleDelete(p.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <FaTrashCan />
                            </button>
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

// Professional Stat Card (duplicated for speed, in production these would be in a component)
function StatCard({ title, value, icon: Icon, color }) {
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
