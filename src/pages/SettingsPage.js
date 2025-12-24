import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { db, auth } from "../firebase";
import Sidebar from "../components/Sidebar";
import { 
  FaGear, 
  FaStore, 
  FaMoneyBillWave, 
  FaEnvelope,
  FaFileArrowDown,
  FaUserGear,
  FaRotateLeft,
  FaCircleCheck,
  FaCircleExclamation
} from "react-icons/fa6";

export default function SettingsPage() {
  const user = auth.currentUser;
  // Business Info
  const [businessName, setBusinessName] = useState("AgriStore");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  
  // Financial Settings
  const [currency, setCurrency] = useState("₹");
  const [taxRate, setTaxRate] = useState(18);
  const [taxName, setTaxName] = useState("GST");
  
  // Invoice Settings
  const [invoicePrefix, setInvoicePrefix] = useState("INV");
  const [invoiceFooter, setInvoiceFooter] = useState("Thank you for your business!");
  
  // Notification Settings
  const [lowStockAlert, setLowStockAlert] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const settingsDoc = doc(db, "settings", "appConfig");
      const docSnap = await getDoc(settingsDoc);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBusinessName(data.businessName || "AgriStore");
        setBusinessAddress(data.businessAddress || "");
        setBusinessPhone(data.businessPhone || "");
        setBusinessEmail(data.businessEmail || "");
        setGstNumber(data.gstNumber || "");
        setCurrency(data.currency || "₹");
        setTaxRate(data.taxRate || 18);
        setTaxName(data.taxName || "GST");
        setInvoicePrefix(data.invoicePrefix || "INV");
        setInvoiceFooter(data.invoiceFooter || "Thank you for your business!");
        setLowStockAlert(data.lowStockAlert !== false);
        setEmailNotifications(data.emailNotifications !== false);
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const settingsDoc = doc(db, "settings", "appConfig");
      await setDoc(settingsDoc, {
        businessName,
        businessAddress,
        businessPhone,
        businessEmail,
        gstNumber,
        currency,
        taxRate: Number(taxRate),
        taxName,
        invoicePrefix,
        invoiceFooter,
        lowStockAlert,
        emailNotifications,
        updatedAt: new Date(),
      });

      setMessage("Settings saved successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      setMessage("Error saving settings: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setMessage("Password reset email sent! Please check your inbox.");
      setTimeout(() => setMessage(""), 5000);
    } catch (error) {
      setMessage("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <div className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Settings</h1>
          <p className="text-gray-600">Configure your application preferences</p>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
            message.includes("Error") 
              ? "bg-red-50 border border-red-100 text-red-700 shadow-sm" 
              : "bg-emerald-50 border border-emerald-100 text-emerald-700 shadow-sm"
          }`}>
            {message.includes("Error") ? <FaCircleExclamation /> : <FaCircleCheck />}
            <span className="font-medium">{message}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-8">
          {/* Business Information */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-4 -mx-6 -mt-6 mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FaStore />
                Business Information
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  className="input-field"
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  className="input-field"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  GST Number
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Address
                </label>
                <textarea
                  className="input-field"
                  rows="3"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Financial Settings */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 -mx-6 -mt-6 mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FaMoneyBillWave />
                Financial Settings
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tax Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={taxName}
                  onChange={(e) => setTaxName(e.target.value)}
                  placeholder="GST, VAT, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  className="input-field"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Invoice Settings */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-4 -mx-6 -mt-6 mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FaGear />
                Invoice Settings
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Invoice Prefix
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                  placeholder="INV"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Example: {invoicePrefix}-{new Date().getFullYear()}-001
                </p>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Invoice Footer Text
                </label>
                <textarea
                  className="input-field"
                  rows="2"
                  value={invoiceFooter}
                  onChange={(e) => setInvoiceFooter(e.target.value)}
                  placeholder="Thank you for your business!"
                />
              </div>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-violet-700 p-4 -mx-6 -mt-6 mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FaEnvelope />
                Notification Settings
              </h3>
            </div>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  checked={lowStockAlert}
                  onChange={(e) => setLowStockAlert(e.target.checked)}
                />
                <div>
                  <p className="font-medium text-gray-900">Low Stock Alerts</p>
                  <p className="text-sm text-gray-600">
                    Get notified when product stock falls below reorder level
                  </p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                />
                <div>
                  <p className="font-medium text-gray-900">Email Notifications</p>
                  <p className="text-sm text-gray-600">
                    Receive email notifications for important events
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* User Profile */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-rose-500 to-pink-600 p-4 -mx-6 -mt-6 mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FaUserGear />
                User Profile
              </h3>
            </div>
            <div className="bg-gray-50/50 backdrop-blur-sm rounded-xl p-6 border border-gray-100">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl shadow-lg flex items-center justify-center text-white text-3xl font-black border-4 border-white">
                  {user?.email?.charAt(0).toUpperCase() || "A"}
                </div>
                <div>
                  <p className="text-2xl font-black text-gray-900 border-b-2 border-rose-100 pb-1 mb-2">
                    {user?.displayName || "Admin User"}
                  </p>
                  <p className="text-sm font-bold text-gray-500 flex items-center gap-2 mb-4">
                    <FaEnvelope className="text-rose-400" />
                    {user?.email || "admin@agristore.com"}
                  </p>
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    className="px-4 py-2 bg-white text-rose-600 border border-rose-200 rounded-lg text-sm font-bold hover:bg-rose-50 transition-all flex items-center gap-2 shadow-sm"
                  >
                    <FaRotateLeft className="text-xs" />
                    Reset Password
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-4 sticky bottom-8 z-20">
            <button
              type="button"
              onClick={fetchSettings}
              className="px-6 py-3 bg-white text-gray-600 border border-gray-200 rounded-xl font-bold hover:bg-gray-50 transition-all shadow-md flex items-center gap-2"
            >
              <FaRotateLeft />
              Discard
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary-200 hover:-translate-y-1 transition-all flex items-center gap-2 disabled:opacity-50 shadow-md"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <FaFileArrowDown />
                  Save Preferences
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
