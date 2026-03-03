import { useEffect } from 'react';

const CustomerHome = ({ setCurrentPage }) => {
  useEffect(() => {
    document.title = 'DealNow - Surat';
  }, []);

  const quotes = [
    "Discover Surat's best — one deal at a time.",
    "Local flavors, local fashion — Explore Surat.",
    "Shop smart in Surat — great places, great prices."
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 py-4 backdrop-blur bg-gradient-to-r from-blue-950/30 to-purple-950/30 border-b border-white/5">
        <div className="flex items-center gap-4">
          <div className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 bg-clip-text text-transparent">DealNow</div>
          <div className="hidden md:flex gap-4 text-sm text-blue-200">
            <button className="hover:text-cyan-300">Home</button>
            <button className="hover:text-cyan-300">Search</button>
            <button className="hover:text-cyan-300">Listing</button>
            <button className="hover:text-cyan-300">About Us</button>
            <button className="hover:text-cyan-300">Help</button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setCurrentPage('login')} className="text-xs px-3 py-1 rounded-md bg-white/5 border border-white/10 hover:bg-white/10">Logout</button>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative md:flex md:items-center">
        <div className="md:w-1/2 p-8 md:p-16 z-10">
          <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 bg-clip-text text-transparent leading-tight">Explore Surat — Local Deals & Experiences</h1>
          <p className="mt-4 text-blue-200">{quotes[Math.floor(Math.random() * quotes.length)]}</p>

          <div className="mt-6 flex gap-3">
            <button className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 text-white text-sm hover:scale-105">Explore Now</button>
            <button className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-blue-200 hover:bg-white/10">View Listings</button>
          </div>
        </div>

        <div className="hidden md:block md:w-1/2 h-[70vh] relative overflow-hidden">
          <div className="absolute inset-0 animate-blob opacity-40 mix-blend-multiply filter blur-2xl bg-amber-500"></div>
          <img src="/surat-cityscape-modern-skyline-vector-10468584.avif" alt="Surat skyline" className="w-full h-full object-cover transform transition-transform duration-[20000ms] ken-zoom"/>
        </div>
      </header>

      {/* City Images Grid */}
      <section className="px-6 md:px-16 py-16 bg-gradient-to-b from-slate-900 to-slate-950">
        <div className="max-w-6xl mx-auto">
          <div className="mb-12 text-center">
            <div className="inline-block mb-4">
              <div className="h-1 w-12 bg-gradient-to-r from-cyan-400 to-purple-500 mx-auto"></div>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-white leading-tight">What Kind of Activity do you Want to try?</h2>
            <p className="text-blue-200 text-lg max-w-2xl mx-auto leading-relaxed">Discover best things to do — restaurants, shopping, hotels, cafes and places around the world by categories. Explore amazing local deals and experiences tailored just for you.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          <div className="group relative rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 bg-gradient-to-br from-slate-800 to-slate-900 p-8 flex flex-col items-center justify-center min-h-64 cursor-pointer">
            <div className="mb-6 text-7xl transition-transform duration-500 group-hover:scale-125">🍽️</div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white mb-2">Restaurants</div>
              <div className="text-sm text-blue-100">Dine at Surat's finest spots</div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 to-purple-500/0 group-hover:from-cyan-500/10 group-hover:to-purple-500/10 transition-all duration-500 rounded-2xl"></div>
          </div>

          <div className="group relative rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 bg-gradient-to-br from-slate-800 to-slate-900 p-8 flex flex-col items-center justify-center min-h-64 cursor-pointer">
            <div className="mb-6 text-7xl transition-transform duration-500 group-hover:scale-125">�️</div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white mb-2">Fashion Shop</div>
              <div className="text-sm text-blue-100">Local boutiques and brands</div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 to-purple-500/0 group-hover:from-cyan-500/10 group-hover:to-purple-500/10 transition-all duration-500 rounded-2xl"></div>
          </div>

          <div className="group relative rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 bg-gradient-to-br from-slate-800 to-slate-900 p-8 flex flex-col items-center justify-center min-h-64 cursor-pointer">
            <div className="mb-6 text-7xl transition-transform duration-500 group-hover:scale-125">✂️</div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white mb-2">Salons</div>
              <div className="text-sm text-blue-100">Grooming & beauty services</div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 to-purple-500/0 group-hover:from-cyan-500/10 group-hover:to-purple-500/10 transition-all duration-500 rounded-2xl"></div>
          </div>
          </div>
        </div>
      </section>

      <footer className="px-6 md:px-16 py-8 text-sm text-blue-300 border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center">Made with ♥ for Surat — DealNow</div>
      </footer>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob { animation: blob 9s infinite; }

        @keyframes ken {
          0% { transform: scale(1) translateY(0); }
          100% { transform: scale(1.06) translateY(-6px); }
        }
        .ken-zoom {
          animation: ken 20s ease-in-out infinite alternate;
          transform-origin: center;
        }
        .ken-zoom-slow {
          animation: ken 24s ease-in-out infinite alternate;
          transform-origin: center;
        }
      `}</style>
    </div>
  );
};

export default CustomerHome;
