import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Car } from 'lucide-react';

export default function NotFound() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="bg-brand-dark min-h-screen pt-32 pb-24 px-6 flex items-center justify-center text-white font-sub dot-pattern"
    >
      <div className="max-w-xl w-full text-center glass-dark p-10 md:p-14 rounded-3xl border border-brand-gold/20 shadow-2xl">
        <p className="text-brand-gold font-black uppercase tracking-[0.3em] text-xs mb-4">
          Page Not Found
        </p>
        <h1 className="text-7xl md:text-8xl font-heading font-black gold-text mb-4">404</h1>
        <p className="text-gray-300 text-base md:text-lg mb-10 leading-relaxed">
          The page you are looking for does not exist or has been moved. Let&apos;s get you back on track.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 bg-gold-gradient text-brand-dark px-8 py-4 rounded-2xl font-black text-base hover:scale-105 transition-transform"
          >
            <Home size={18} />
            Back to Home
          </Link>
          <Link
            to="/booking"
            className="inline-flex items-center justify-center gap-2 bg-white/5 border border-white/20 text-white px-8 py-4 rounded-2xl font-black text-base hover:bg-white hover:text-brand-dark transition-colors"
          >
            <Car size={18} />
            Book a Ride
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
