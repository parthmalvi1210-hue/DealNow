import { useState } from 'react';
import axios from 'axios';
import { validateEmail, validatePassword, getPasswordErrorMessage } from './utils/validation';

const ChangePassword = ({ setCurrentPage }) => {
  const [formData, setFormData] = useState({
    email: '',
    previousPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [showPreviousPassword, setShowPreviousPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setVerifyingEmail(true);
    setError('');
    setMessage('');

    if (!formData.email) {
      setError('❌ Please enter your email address');
      setVerifyingEmail(false);
      return;
    }

    if (!validateEmail(formData.email)) {
      setError('❌ Please enter a valid email address');
      setVerifyingEmail(false);
      return;
    }

    try {
      const response = await axios.post(
        'http://localhost:5000/api/auth/verify-email',
        { email: formData.email }
      );

      if (response.data.exists) {
        setEmailVerified(true);
        setMessage('✓ Email verified! You can now change your password');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || '❌ Email not found. Please check and try again.');
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    // Validation checks
    if (!formData.previousPassword || !formData.newPassword || !formData.confirmPassword) {
      setError('❌ All fields are required');
      setLoading(false);
      return;
    }

    if (formData.previousPassword === formData.newPassword) {
      setError('❌ New password cannot be the same as previous password');
      setLoading(false);
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('❌ New passwords do not match');
      setLoading(false);
      return;
    }

    // Password validation for new password
    if (!validatePassword(formData.newPassword)) {
      setError('❌ Invalid password format. ' + getPasswordErrorMessage(formData.newPassword));
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:5000/api/auth/change-password',
        {
          email: formData.email,
          previousPassword: formData.previousPassword,
          newPassword: formData.newPassword
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage('✓ Password changed successfully');
      
      // Reset form
      setFormData({
        email: localStorage.getItem('email') || '',
        previousPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

      setTimeout(() => {
        setMessage('');
        setCurrentPage('login');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-slate-950 flex items-stretch justify-between relative overflow-hidden">
      {/* Left Section - Form */}
      <div className="w-full md:w-1/3 flex flex-col items-center justify-center p-4 md:p-6 relative z-10 h-screen overflow-hidden">
        {/* Animated background blobs */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-5 animate-blob"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-5 animate-blob animation-delay-2000"></div>

        <div className="w-full max-w-sm relative z-10 h-full flex flex-col justify-center">
          {/* Card */}
          <div className="backdrop-blur-xl bg-gradient-to-br from-blue-950/40 to-purple-950/40 border border-blue-400/30 rounded-2xl shadow-2xl p-7">
            {/* Header */}
            <div className="mb-5">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 bg-clip-text text-transparent mb-1">
                Change Password
              </h1>
              <p className="text-blue-200 text-xs font-light">Update your account password securely</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Email Field */}
              <div className="group">
                <label htmlFor="email" className="block text-xs font-semibold text-blue-100 mb-1">
                  Email Address
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                    disabled={emailVerified}
                    className={`flex-1 px-3 py-2 bg-white/5 border rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none transition duration-300 ${
                      emailVerified
                        ? 'border-green-400/30 bg-green-500/5 text-green-300 cursor-not-allowed'
                        : 'border-purple-400/30 focus:border-purple-400 focus:ring-1 focus:ring-purple-400/30'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={handleVerifyEmail}
                    disabled={emailVerified || verifyingEmail}
                    className={`px-3 py-2 rounded-lg font-bold text-xs transition duration-300 whitespace-nowrap ${
                      emailVerified
                        ? 'bg-green-500/30 border border-green-400/50 text-green-300 cursor-not-allowed'
                        : verifyingEmail
                        ? 'bg-gray-600/50 cursor-not-allowed text-gray-300'
                        : 'bg-blue-500/30 border border-blue-400/50 text-blue-300 hover:bg-blue-500/50 active:scale-95'
                    }`}
                  >
                    {emailVerified ? '✓ Verified' : verifyingEmail ? '⏳...' : '🔍 Verify'}
                  </button>
                </div>
              </div>

              {/* Previous Password Field */}
              <div className="group">
                <label htmlFor="previousPassword" className="block text-xs font-semibold text-blue-100 mb-1">
                  Previous Password
                </label>
                <div className="relative">
                  <input
                    type={showPreviousPassword ? "text" : "password"}
                    id="previousPassword"
                    name="previousPassword"
                    value={formData.previousPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    disabled={!emailVerified}
                    className={`w-full px-3 py-2 bg-white/5 border rounded-lg text-white placeholder-gray-400 text-xs transition duration-300 ${
                      emailVerified
                        ? 'border-pink-400/30 focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-400/30'
                        : 'border-gray-400/30 bg-gray-800/30 text-gray-500 cursor-not-allowed'
                    }`}
                    required={emailVerified}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPreviousPassword(!showPreviousPassword)}
                    disabled={!emailVerified}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 text-xs transition ${
                      emailVerified
                        ? 'text-gray-400 hover:text-cyan-400 cursor-pointer'
                        : 'text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {showPreviousPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              {/* New Password Field */}
              <div className="group">
                <label htmlFor="newPassword" className="block text-xs font-semibold text-blue-100 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    id="newPassword"
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    disabled={!emailVerified}
                    className={`w-full px-3 py-2 bg-white/5 border rounded-lg text-white placeholder-gray-400 text-xs transition duration-300 ${
                      emailVerified
                        ? 'border-cyan-400/30 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30'
                        : 'border-gray-400/30 bg-gray-800/30 text-gray-500 cursor-not-allowed'
                    }`}
                    required={emailVerified}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    disabled={!emailVerified}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 text-xs transition ${
                      emailVerified
                        ? 'text-gray-400 hover:text-cyan-400 cursor-pointer'
                        : 'text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {showNewPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              {/* Confirm Password Field */}
              <div className="group">
                <label htmlFor="confirmPassword" className="block text-xs font-semibold text-blue-100 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    disabled={!emailVerified}
                    className={`w-full px-3 py-2 bg-white/5 border rounded-lg text-white placeholder-gray-400 text-xs transition duration-300 ${
                      emailVerified
                        ? 'border-green-400/30 focus:outline-none focus:border-green-400 focus:ring-1 focus:ring-green-400/30'
                        : 'border-gray-400/30 bg-gray-800/30 text-gray-500 cursor-not-allowed'
                    }`}
                    required={emailVerified}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={!emailVerified}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 text-xs transition ${
                      emailVerified
                        ? 'text-gray-400 hover:text-cyan-400 cursor-pointer'
                        : 'text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-500/30 border border-red-400/50 text-red-200 px-2 py-1 rounded-lg text-xs backdrop-blur-sm">
                  {error}
                </div>
              )}

              {/* Success Message */}
              {message && (
                <div className="bg-green-500/30 border border-green-400/50 text-green-200 px-2 py-1 rounded-lg text-xs backdrop-blur-sm">
                  {message}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !emailVerified}
                className={`w-full py-2 px-3 rounded-lg font-bold text-white text-xs transition duration-300 transform ${
                  !emailVerified
                    ? 'bg-gray-600/30 cursor-not-allowed text-gray-400'
                    : loading
                    ? 'bg-gray-600/50 cursor-not-allowed'
                    : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 hover:shadow-lg hover:shadow-blue-500/40 hover:scale-105 active:scale-95'
                }`}
              >
                {!emailVerified ? (
                  <span className="text-xs">Verify email first</span>
                ) : loading ? (
                  <span className="flex items-center justify-center gap-1 text-xs">
                    <span className="animate-spin">⏳</span>
                    Updating...
                  </span>
                ) : (
                  '🔐 Update Password'
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
              </div>
            </div>

            {/* Back to Login */}
            <p className="text-center text-blue-300 text-xs">
              <button 
                onClick={() => setCurrentPage('login')}
                className="font-bold text-cyan-400 hover:text-cyan-300 transition cursor-pointer bg-none border-none p-0"
              >
                ← Back to Login
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Right Section - Image */}
      <div className="hidden md:flex w-2/3 h-screen relative items-center justify-center overflow-hidden bg-slate-950">
        <img 
          src="/dealnow-hero.jpg" 
          alt="DealNow - Location Based Discounts" 
          className="h-full w-auto object-contain"
        />
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </div>
  );
};

export default ChangePassword;
