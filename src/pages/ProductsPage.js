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
  FaBoxesStacked, 
  FaPenToSquare, 
  FaTrashCan, 
  FaPlus,
  FaMagnifyingGlass,
  FaArrowLeftLong,
  FaArrowTrendUp
} from "react-icons/fa6";

export default function ProductsPage() {
  const { currentUser } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  
  // Form states
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("");
  const [unit, setUnit] = useState("kg");
  const [reorderLevel, setReorderLevel] = useState("5");
  const [description, setDescription] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [stats, setStats] = useState({
    total: 0,
    lowStock: 0,
    value: 0
  });

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, "products"),
      where("userId", "==", currentUser.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setProducts(list);
      setFilteredProducts(list);
      calculateStats(list);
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

  useEffect(() => {
    const filtered = products.filter((p) => {
      const matchesSearch = 
        (p.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (p.sku?.toLowerCase() || "").includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === "All" || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
    setFilteredProducts(filtered);
  }, [searchTerm, categoryFilter, products]);

  const calculateStats = (list) => {
    const total = list.length;
    const lowStock = list.filter((p) => Number(p.stock) <= Number(p.reorderLevel)).length;
    const value = list.reduce((sum, p) => sum + (Number(p.stock) * Number(p.purchasePrice)), 0);
    setStats({ total, lowStock, value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!name.trim()) {
      alert("Product Name is required");
      return;
    }
    if (!purchasePrice || Number(purchasePrice) <= 0) {
      alert("Valid Purchase Price is required");
      return;
    }
    if (!salePrice || Number(salePrice) <= 0) {
      alert("Valid Sale Price is required");
      return;
    }
    if (Number(salePrice) < Number(purchasePrice)) {
      alert("Sale Price cannot be less than Purchase Price");
      return;
    }
    if (stock === "" || Number(stock) < 0) {
      alert("Valid Stock quantity is required");
      return;
    }

    const data = {
      name,
      sku,
      category,
      purchasePrice: Number(purchasePrice),
      salePrice: Number(salePrice),
      stock: Number(stock),
      unit,
      reorderLevel: Number(reorderLevel),
      description,
      expirationDate,
      imageUrl: imageFile ? imageFile.name : "",
      userId: currentUser.uid,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editId) {
        await updateDoc(doc(db, "products", editId), data);
        setEditId(null);
      } else {
        await addDoc(collection(db, "products"), { 
          ...data, 
          createdAt: serverTimestamp() 
        });
      }
      resetForm();
      setShowForm(false);
    } catch (error) {
      alert("Error saving product: " + error.message);
    }
  };

  const handleEdit = (product) => {
    setName(product.name);
    setSku(product.sku || "");
    setCategory(product.category || "");
    setPurchasePrice(product.purchasePrice);
    setSalePrice(product.salePrice);
    setStock(product.stock);
    setUnit(product.unit || "kg");
    setReorderLevel(product.reorderLevel || 5);
    setDescription(product.description || "");
    setExpirationDate(product.expirationDate || "");
    setImageFile(null);
    setEditId(product.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      await deleteDoc(doc(db, "products", id));
    }
  };

  const resetForm = () => {
    setName("");
    setSku("");
    setCategory("");
    setPurchasePrice("");
    setSalePrice("");
    setStock("");
    setUnit("kg");
    setReorderLevel("5");
    setDescription("");
    setExpirationDate("");
    setImageFile(null);
    setEditId(null);
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                {showForm ? (editId ? "Edit Product" : "Add New Product") : "Inventory Management"}
              </h1>
              <p className="text-gray-600">
                {showForm ? "Fill in the details below to save product information" : "Track and manage your agricultural products and stock levels"}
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
                  Add Product
                </>
              )}
            </button>
          </div>

          {showForm ? (
            /* Form View */
            <div className="card mb-8 animate-fadeIn">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                {editId ? "Edit Product Details" : "New Product Details"}
              </h3>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g., Organic Fertilizers"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SKU / Code</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Product SKU"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                  <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">Select Category</option>
                    <option value="Seeds">Seeds</option>
                    <option value="Fertilizers">Fertilizers</option>
                    <option value="Pesticides">Pesticides</option>
                    <option value="Tools">Tools</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Purchase Price <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="0.00"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sale Price <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="0.00"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Stock <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                    <select className="input-field" value={unit} onChange={(e) => setUnit(e.target.value)}>
                      <option value="kg">kg</option>
                      <option value="ltr">ltr</option>
                      <option value="pcs">pcs</option>
                      <option value="bags">bags</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Reorder Lvl</label>
                    <input
                      type="number"
                      className="input-field"
                      value={reorderLevel}
                      onChange={(e) => setReorderLevel(e.target.value)}
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    className="input-field"
                    placeholder="Product description..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows="3"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Expiration Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Product Image</label>
                  <input
                    type="file"
                    className="input-field"
                    onChange={(e) => setImageFile(e.target.files[0])}
                  />
                </div>
                <div className="md:col-span-2 pt-4 border-t border-gray-100 flex gap-4">
                  <button type="submit" className="btn-primary">
                    {editId ? "Update Product" : "Save Product"}
                  </button>
                  <button type="button" onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }} className="btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* List View */
            <>
              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Products" value={stats.total} icon={FaBoxesStacked} color="blue" />
                <StatCard title="Low Stock Items" value={stats.lowStock} icon={FaBoxesStacked} color="red" />
                <StatCard title="Inventory Value" value={`₹${stats.value.toLocaleString()}`} icon={FaArrowTrendUp} color="emerald" />
              </div>

              {/* Search and Filter */}
              <div className="card mb-6">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <FaMagnifyingGlass className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      className="input-field pl-10"
                      placeholder="Search products by name or SKU..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="w-full sm:w-48">
                    <select 
                      className="input-field"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option value="All">All Categories</option>
                      <option value="Seeds">Seeds</option>
                      <option value="Fertilizers">Fertilizers</option>
                      <option value="Pesticides">Pesticides</option>
                      <option value="Tools">Tools</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="card !p-0 overflow-hidden">
                <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[220px]">
                  <table className="w-full relative">
                    <thead className="sticky top-0 z-10 bg-gray-50 border-b border-gray-100">
                      <tr className="table-header">
                        <th className="px-4 py-3 text-left">Product</th>
                        <th className="px-4 py-3 text-left">SKU</th>
                        <th className="px-4 py-3 text-left">Category</th>
                        <th className="px-4 py-3 text-right">P. Price</th>
                        <th className="px-4 py-3 text-right">S. Price</th>
                        <th className="px-4 py-3 text-center">Stock</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map((p) => (
                          <tr key={p.id} className="table-row">
                            <td className="px-4 py-3">
                              <p className="font-medium text-gray-900">{p.name}</p>
                              {Number(p.stock) <= Number(p.reorderLevel) && (
                                <span className="text-[10px] font-bold text-red-500 uppercase">Low Stock</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500">{p.sku || "-"}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-1 bg-gray-50 text-gray-700 rounded text-[10px] font-bold uppercase border border-gray-100">
                                {p.category || "General"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right text-sm">₹{p.purchasePrice}</td>
                            <td className="px-4 py-3 text-right text-sm">₹{p.salePrice}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`font-bold ${Number(p.stock) <= Number(p.reorderLevel) ? "text-red-500" : "text-gray-700"}`}>
                                {p.stock} <span className="text-[10px] font-normal text-gray-400">{p.unit}</span>
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => handleEdit(p)}
                                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                  title="Edit"
                                >
                                  <FaPenToSquare />
                                </button>
                                <button
                                  onClick={() => handleDelete(p.id)}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Delete"
                                >
                                  <FaTrashCan />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" className="px-4 py-12 text-center text-gray-500 italic bg-gray-50/30">
                            <FaBoxesStacked className="mx-auto text-gray-200 text-4xl mb-3" />
                            No products found in inventory.
                          </td>
                        </tr>
                      )}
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

// Professional Stat Card with Full Color Gradients
function StatCard({ title, value, icon: Icon, color, trend }) {
  const gradientClasses = {
    purple: "from-purple-500 via-purple-600 to-indigo-700",
    emerald: "from-emerald-500 via-emerald-600 to-teal-700",
    blue: "from-blue-500 via-blue-600 to-indigo-700",
    amber: "from-amber-400 via-amber-500 to-orange-600",
    red: "from-red-500 via-red-600 to-rose-700",
  };

  const shadowClasses = {
    purple: "shadow-purple-200/50 hover:shadow-purple-300/60",
    green: "shadow-emerald-200/50 hover:shadow-emerald-300/60",
    blue: "shadow-blue-200/50 hover:shadow-blue-300/60",
    amber: "shadow-amber-200/50 hover:shadow-amber-300/60",
    red: "shadow-red-200/50 hover:shadow-red-300/60",
  };

  return (
    <div className={`relative p-6 rounded-2xl bg-gradient-to-br ${gradientClasses[color]} ${shadowClasses[color]} shadow-xl hover:-translate-y-2 transition-all duration-300 overflow-hidden group h-full`}>
      {/* Decorative glass effect */}
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
      <div className="absolute -left-4 -bottom-4 w-24 h-24 bg-black/5 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
      
      <div className="relative z-10 flex items-start justify-between h-full">
        <div className="flex-1 text-white">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80 mb-1">{title}</p>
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
        <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-lg flex items-center justify-center border border-white/20 shadow-inner group-hover:rotate-6 transition-transform duration-300">
          <Icon className="text-white text-2xl" />
        </div>
      </div>
    </div>
  );
}
