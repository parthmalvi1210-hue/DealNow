import { useState } from 'react';
import axios from 'axios';
import { validateEmail } from './utils/validation';

const ServiceSelection = ({ setCurrentPage }) => {
  const [formData, setFormData] = useState({
    companyName: '',
    companyType: 'restaurant',
    ownerName: '',
    ownerEmail: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.companyName || !formData.ownerName || !formData.ownerEmail) {
      setError('❌ All fields are required');
      setLoading(false);
      return;
    }

    if (!validateEmail(formData.ownerEmail)) {
      setError('❌ Please enter a valid email address');
      setLoading(false);
      return;
    }

    try {
      const userEmail = localStorage.getItem('pendingBusinessEmail');
      
      if (!userEmail) {
        setError('❌ Account verification error. Please go back to Register.');
        setLoading(false);
        return;
      }

      const response = await axios.post('http://localhost:5000/api/auth/service-selection', {
        ...formData,
        userEmail: userEmail 
      });
      
      setMessage('✓ Services updated! Admin will review your account soon.');
      localStorage.removeItem('pendingBusinessEmail');

      setTimeout(() => {
        setCurrentPage('login'); 
      }, 3000);

    } catch (err) {
      console.error("FULL ERROR:", err);
      // This will force the red box to show the EXACT issue (e.g., Network Error, 404, etc.)
      const actualError = err.response?.data?.message || err.message || "Server connection failed";
      setError(`⚠️ ERROR: ${actualError}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-slate-950 flex items-stretch justify-between relative overflow-hidden">
      <div className="w-full md:w-1/3 flex flex-col items-center justify-center p-4 md:p-6 relative z-10 h-screen overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-5 animate-blob"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-5 animate-blob animation-delay-2000"></div>

        <div className="w-full max-w-sm relative z-10 h-full flex flex-col justify-center">
          <div className="backdrop-blur-xl bg-gradient-to-br from-blue-950/40 to-purple-950/40 border border-blue-400/30 rounded-2xl shadow-2xl p-7">
            <div className="mb-5">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 bg-clip-text text-transparent mb-1">Business Details</h1>
              <p className="text-blue-200 text-xs font-light">Please select your services to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="group">
                <label htmlFor="companyName" className="block text-xs font-semibold text-blue-100 mb-1">Company Name</label>
                <input type="text" id="companyName" name="companyName" value={formData.companyName} onChange={handleChange} placeholder="e.g. Surat Spice Restaurant" className="w-full px-3 py-2 bg-white/5 border border-cyan-400/30 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition duration-300" required />
              </div>

              <div className="group">
                <label htmlFor="companyType" className="block text-xs font-semibold text-blue-100 mb-1">Company Type</label>
                <select id="companyType" name="companyType" value={formData.companyType} onChange={handleChange} className="w-full px-3 py-2 bg-white/5 border border-blue-400/30 rounded-lg text-white text-xs focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30 transition duration-300 cursor-pointer">
                  <option value="restaurant" className="bg-slate-800">🍽️ Restaurant</option>
                  <option value="hotel" className="bg-slate-800">🏨 Hotel</option>
                  <option value="cafe" className="bg-slate-800">☕ Cafe</option>
                  <option value="salon" className="bg-slate-800">✂️ Salon</option>
                  <option value="spa" className="bg-slate-800">💆 Spa</option>
                  <option value="fashion_shop" className="bg-slate-800">👗 Fashion Shop</option>
                </select>
              </div>

              <div className="group">
                <label htmlFor="ownerName" className="block text-xs font-semibold text-blue-100 mb-1">Owner Name</label>
                <input type="text" id="ownerName" name="ownerName" value={formData.ownerName} onChange={handleChange} placeholder="Full Name" className="w-full px-3 py-2 bg-white/5 border border-purple-400/30 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/30 transition duration-300" required />
              </div>

              <div className="group">
                <label htmlFor="ownerEmail" className="block text-xs font-semibold text-blue-100 mb-1">Owner's Email</label>
                <input type="email" id="ownerEmail" name="ownerEmail" value={formData.ownerEmail} onChange={handleChange} placeholder="owner@business.com" className="w-full px-3 py-2 bg-white/5 border border-pink-400/30 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-400/30 transition duration-300" required />
              </div>

              {error && <div className="bg-red-500/30 border border-red-400/50 text-red-200 px-2 py-1 rounded-lg text-xs backdrop-blur-sm">{error}</div>}
              {message && <div className="bg-green-500/30 border border-green-400/50 text-green-200 px-2 py-1 rounded-lg text-xs backdrop-blur-sm">{message}</div>}

              <button type="submit" disabled={loading} className={`w-full mt-2 py-2 px-3 rounded-lg font-bold text-white text-xs transition duration-300 transform ${loading ? 'bg-gray-600/50 cursor-not-allowed' : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 hover:shadow-lg hover:shadow-blue-500/40 hover:scale-105 active:scale-95'}`}>
                {loading ? <span className="flex items-center justify-center gap-1 text-xs"><span className="animate-spin">⏳</span>Submitting...</span> : '✅ Submit Details'}
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="hidden md:flex w-2/3 h-screen relative items-center justify-center overflow-hidden bg-slate-950">
        <img src="/dealnow-hero.jpg" alt="DealNow - Location Based Discounts" className="h-full w-auto object-contain" />
      </div>
      <style>{`@keyframes blob { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(30px, -50px) scale(1.1); } 66% { transform: translate(-20px, 20px) scale(0.9); } } .animate-blob { animation: blob 7s infinite; } .animation-delay-2000 { animation-delay: 2s; }`}</style>
    </div>
  );
};

export default ServiceSelection;