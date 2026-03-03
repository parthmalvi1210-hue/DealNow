import { useState } from 'react';
import axios from 'axios';
import { validateEmail, validatePassword, getPasswordErrorMessage } from './utils/validation';

const Register = ({ setCurrentPage }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user'
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    if (!formData.name || !formData.email || !formData.password) {
      setError('All fields are required');
      setLoading(false);
      return;
    }

    if (!validateEmail(formData.email)) {
      setError('❌ Please enter a valid email address');
      setLoading(false);
      return;
    }

    if (!validatePassword(formData.password)) {
      setError('❌ ' + getPasswordErrorMessage(formData.password));
      setLoading(false);
      return;
    }

    try {
      const selectedRole = formData.role; 
      const registeredEmail = formData.email;
      
      await axios.post('http://localhost:5000/api/auth/register', formData);
      
      // Save email for Service Selection page
      localStorage.setItem('pendingBusinessEmail', registeredEmail); 
      
      setFormData({ name: '', email: '', password: '', role: 'user' });

      if (selectedRole === 'seller') {
        setTimeout(() => {
          alert("Your account is under review by admin please select your services");
          setCurrentPage('serviceSelection');
        }, 100); 
      } else {
        setMessage('✓ Registration successful! Redirecting to login...');
        setTimeout(() => {
          setMessage('');
          setCurrentPage('login');
        }, 2000);
      }
      
    } catch (err) {
      setError(err.response?.data?.message || '❌ Registration failed. Please try again.');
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
              <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 bg-clip-text text-transparent mb-1">DealNow</h1>
              <p className="text-blue-200 text-xs font-light">Get amazing deals near you</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="group">
                <label htmlFor="name" className="block text-xs font-semibold text-blue-100 mb-1">Full Name</label>
                <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" className="w-full px-3 py-2 bg-white/5 border border-cyan-400/30 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 transition duration-300" required />
              </div>

              <div className="group">
                <label htmlFor="email" className="block text-xs font-semibold text-blue-100 mb-1">Email Address</label>
                <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="your@email.com" className="w-full px-3 py-2 bg-white/5 border border-purple-400/30 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/30 transition duration-300" required />
              </div>

              <div className="group">
                <label htmlFor="password" className="block text-xs font-semibold text-blue-100 mb-1">Password</label>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} id="password" name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" className="w-full px-3 py-2 bg-white/5 border border-pink-400/30 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-400/30 transition duration-300" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-cyan-400 transition text-xs">{showPassword ? '👁️' : '👁️‍🗨️'}</button>
                </div>
              </div>

              <div className="group">
                <label htmlFor="role" className="block text-xs font-semibold text-blue-100 mb-1">I am a</label>
                <select id="role" name="role" value={formData.role} onChange={handleChange} className="w-full px-3 py-2 bg-white/5 border border-blue-400/30 rounded-lg text-white text-xs focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30 transition duration-300 cursor-pointer">
                  <option value="user" className="bg-slate-800">👤 Customer</option>
                  <option value="seller" className="bg-slate-800">🏪 Business</option>
                  <option value="admin" className="bg-slate-800">⚙️ Admin</option>
                </select>
              </div>

              {error && <div className="bg-red-500/30 border border-red-400/50 text-red-200 px-2 py-1 rounded-lg text-xs backdrop-blur-sm">⚠️ {error}</div>}
              {message && <div className="bg-green-500/30 border border-green-400/50 text-green-200 px-2 py-1 rounded-lg text-xs backdrop-blur-sm">✓ {message}</div>}

              <button type="submit" disabled={loading} className={`w-full py-2 px-3 rounded-lg font-bold text-white text-xs transition duration-300 transform ${loading ? 'bg-gray-600/50 cursor-not-allowed' : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 hover:shadow-lg hover:shadow-blue-500/40 hover:scale-105 active:scale-95'}`}>
                {loading ? <span className="flex items-center justify-center gap-1 text-xs"><span className="animate-spin">⏳</span>Creating...</span> : '🚀 Join DealNow'}
              </button>
            </form>

            <div className="relative my-2"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div></div>
            <p className="text-center text-blue-300 text-xs">Existing user? <button onClick={() => setCurrentPage('login')} className="font-bold text-cyan-400 hover:text-cyan-300 transition cursor-pointer bg-none border-none p-0">Sign in</button></p>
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

export default Register;