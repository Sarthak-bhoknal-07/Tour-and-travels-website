import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { motion } from 'framer-motion';
import { Star, Send, CheckCircle2, Car, Phone, User, MessageSquareQuote } from 'lucide-react';
import { vehicles } from '../data/vehicles';
import { usePageSEO } from '../utils/seo';
import { db } from '../utils/firebase';

const HIGHLIGHT_TAGS = [
  'Punctual Pickup',
  'Clean AC Car',
  'Polite Driver',
  'Safe Driving',
  'Fair Pricing',
];

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

const STORAGE_KEY = 'aadishakti_feedback_reviews';

const formatReviewDate = (dateVal) => {
  if (!dateVal) return 'Recent';
  const date = typeof dateVal?.toDate === 'function' ? dateVal.toDate() : new Date(dateVal);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function Feedback() {
  usePageSEO({
    title: 'Customer Reviews & Feedback | Aadishakti Tours & Travels Pune',
    description: 'Read verified passenger reviews and share your feedback with Aadishakti Tours & Travels Pune.',
    path: '/feedback',
  });
  const [reviews, setReviews] = useState([]);
  const [activeFilter, setActiveFilter] = useState('ALL');

  const [formData, setFormData] = useState({
    customerName: '',
    vehicle: vehicles[0]?.name || 'Ertiga',
    mobileNumber: '',
    rating: 0,
    tags: ['Punctual Pickup', 'Clean AC Car'],
    comment: '',
  });

  const [status, setStatus] = useState({ loading: false, success: false, error: '' });

  useEffect(() => {
    if (db) {
      const q = query(collection(db, 'feedbacks'), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setReviews(items);
        },
        (err) => {
          console.error('Firestore feedback error:', err);
        }
      );
      return () => unsubscribe();
    }

    const loadFeedback = async () => {
      const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '');
      if (apiBaseUrl) {
        try {
          const res = await axios.get(`${apiBaseUrl}/api/feedback`, { timeout: 6000 });
          if (Array.isArray(res.data) && res.data.length > 0) {
            setReviews(res.data);
            return;
          }
        } catch (err) {
          console.error('Feedback fetch error:', err);
        }
      }

      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setReviews(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      }
    };

    loadFeedback();
  }, []);

  const toggleTag = (tag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status.loading) return;

    if (formData.rating < 1 || formData.rating > 5) {
      setStatus({ loading: false, success: false, error: 'Please select a star rating (1 to 5).' });
      return;
    }
    if (formData.customerName.trim().length < 2) {
      setStatus({ loading: false, success: false, error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (formData.comment.trim().length < 5) {
      setStatus({ loading: false, success: false, error: 'Please share a short review (at least 5 characters).' });
      return;
    }

    setStatus({ loading: true, success: false, error: '' });

    const payload = {
      customerName: formData.customerName.trim(),
      vehicle: formData.vehicle,
      rating: formData.rating,
      tags: formData.tags.join(', '),
      comment: formData.comment.trim(),
      mobileNumber: formData.mobileNumber.replace(/\D/g, '').slice(-10),
    };

    if (db) {
      try {
        await addDoc(collection(db, 'feedbacks'), {
          customerName: payload.customerName,
          vehicle: payload.vehicle,
          rating: payload.rating,
          tags: payload.tags,
          comment: payload.comment,
          createdAt: serverTimestamp(),
        });
        setFormData({
          customerName: '',
          vehicle: vehicles[0]?.name || 'Ertiga',
          mobileNumber: '',
          rating: 0,
          tags: ['Punctual Pickup', 'Clean AC Car'],
          comment: '',
        });
        setStatus({ loading: false, success: true, error: '' });
        return;
      } catch (err) {
        console.error('Firestore submit error:', err);
        setStatus({
          loading: false,
          success: false,
          error: 'Could not save review right now. Please try again.',
        });
        return;
      }
    }

    let savedReview = {
      ...payload,
      id: `local-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '');
    if (apiBaseUrl) {
      try {
        const res = await axios.post(`${apiBaseUrl}/api/feedback`, payload, { timeout: 8000 });
        if (res.data) {
          savedReview = res.data;
        }
      } catch (err) {
        console.error('Feedback submit error:', err);
      }
    }

    const updated = [savedReview, ...reviews];
    setReviews(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }

    setFormData({
      customerName: '',
      vehicle: vehicles[0]?.name || 'Ertiga',
      mobileNumber: '',
      rating: 0,
      tags: ['Punctual Pickup', 'Clean AC Car'],
      comment: '',
    });
    setStatus({ loading: false, success: true, error: '' });
  };

  const filteredReviews = activeFilter === 'ALL'
    ? reviews
    : reviews.filter((r) => (r.vehicle || '').toLowerCase().includes(activeFilter.toLowerCase()));

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviews.length).toFixed(1)
    : '—';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pt-28 pb-24 min-h-screen bg-brand-dark px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <p className="text-brand-gold font-bold uppercase tracking-[0.3em] text-xs mb-3">
            Passenger Stories
          </p>
          <h1 className="text-4xl sm:text-6xl font-heading font-black text-white mb-4">
            Customer <span className="gold-text">Feedback</span>
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto text-base sm:text-lg">
            Your experience helps us serve better. Share your journey with Aadishakti Tours &amp; Travels or read what our passengers say.
          </p>

          <div className="mt-8 inline-flex items-center gap-4 glass-card px-6 py-3 border border-brand-gold/30 rounded-2xl">
            <span className="text-3xl font-heading font-black text-brand-gold">{avgRating}</span>
            <div className="text-left">
              <div className="flex items-center gap-1 text-brand-gold">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="w-4 h-4 fill-brand-gold" />
                ))}
              </div>
              <p className="text-xs text-gray-400 font-sub">
                Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Feedback Form */}
          <div className="lg:col-span-5">
            {status.success ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white p-8 md:p-10 rounded-3xl shadow-2xl text-center border-t-8 border-brand-gold"
              >
                <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-green-100">
                  <CheckCircle2 className="w-10 h-10 text-green-600" />
                </div>
                <h2 className="text-3xl font-heading font-black text-gray-900 mb-3">Thank You!</h2>
                <p className="text-gray-600 mb-8 font-medium">
                  Your feedback has been published. We truly appreciate you travelling with Aadishakti Tours!
                </p>
                <button
                  type="button"
                  onClick={() => setStatus({ loading: false, success: false, error: '' })}
                  className="bg-brand-dark text-white px-8 py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-brand-gold hover:text-brand-dark transition-colors"
                >
                  Write Another Review
                </button>
              </motion.div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white p-6 md:p-8 rounded-[2rem] shadow-2xl border-t-[10px] border-brand-gold text-gray-900 space-y-5"
              >
                <div>
                  <h2 className="text-2xl md:text-3xl font-heading font-black text-gray-900">
                    Share Your <span className="text-brand-gold italic">Journey</span>
                  </h2>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">
                    Takes less than 30 seconds
                  </p>
                </div>

                {status.error && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold">
                    {status.error}
                  </div>
                )}

                {/* Star Rating */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">
                    Overall Rating *
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormData({ ...formData, rating: star })}
                        className="transition-transform hover:scale-110 focus:outline-none"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= formData.rating
                              ? 'text-brand-gold fill-brand-gold'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-black uppercase tracking-wider text-brand-gold">
                      {formData.rating > 0
                        ? `${formData.rating}/5 • ${RATING_LABELS[formData.rating]}`
                        : 'Select stars'}
                    </span>
                  </div>
                </div>

                {/* Name */}
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Full Name *"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-3 pl-10 pr-3 text-sm font-bold outline-none focus:border-brand-gold focus:bg-white"
                  />
                </div>

                {/* Vehicle & Optional Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <Car className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={formData.vehicle}
                      onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-3 pl-10 pr-3 text-sm font-bold outline-none focus:border-brand-gold focus:bg-white"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name} ({v.seats} Seater)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="Mobile Number (Optional)"
                      value={formData.mobileNumber}
                      onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-3 pl-10 pr-3 text-sm font-bold outline-none focus:border-brand-gold focus:bg-white"
                    />
                  </div>
                </div>

                {/* Quick Highlight Tags */}
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">
                    What did you like?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {HIGHLIGHT_TAGS.map((tag) => {
                      const active = formData.tags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                            active
                              ? 'bg-brand-gold/15 border-brand-gold text-gray-900'
                              : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                          }`}
                        >
                          {active ? '✓ ' : ''}{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Comment */}
                <div>
                  <textarea
                    rows="3"
                    required
                    placeholder="Write your experience with Sandip & team... *"
                    value={formData.comment}
                    onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3.5 text-sm font-bold outline-none focus:border-brand-gold focus:bg-white resize-none"
                  />
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  disabled={status.loading}
                  type="submit"
                  className="w-full py-4 rounded-2xl bg-brand-dark text-white font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2.5 hover:bg-gold-gradient hover:text-brand-dark transition-all shadow-lg"
                >
                  <Send className="w-4 h-4" />
                  {status.loading ? 'Submitting...' : 'Submit Feedback'}
                </motion.button>
              </form>
            )}
          </div>

          {/* Right: Customer Reviews Showcase */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-heading font-bold text-white flex items-center gap-2">
                <MessageSquareQuote className="w-6 h-6 text-brand-gold" />
                Verified Passenger Reviews
              </h2>
              <div className="flex flex-wrap gap-2">
                {['ALL', ...vehicles.map((v) => v.name)].map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setActiveFilter(filter)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      activeFilter === filter
                        ? 'bg-gold-gradient text-brand-dark'
                        : 'glass-card text-gray-300 border border-white/10 hover:border-brand-gold/40'
                    }`}
                  >
                    {filter === 'ALL' ? 'All Vehicles' : filter}
                  </button>
                ))}
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="glass-card p-8 text-center border border-white/10 rounded-2xl text-gray-400">
                {activeFilter === 'ALL'
                  ? 'No reviews yet. Be the first to share your experience!'
                  : `No reviews for ${activeFilter} yet. Be the first to share your experience!`}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReviews.map((review, idx) => {
                  const tagList = (review.tags || '')
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean);
                  return (
                    <motion.div
                      key={review.id || idx}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-gold/30 transition-colors space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-4 h-4 ${
                                n <= (review.rating || 5)
                                  ? 'text-brand-gold fill-brand-gold'
                                  : 'text-gray-600'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-gray-400">{formatReviewDate(review.createdAt)}</span>
                      </div>

                      <p className="text-gray-200 leading-relaxed">"{review.comment}"</p>

                      {tagList.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {tagList.map((tag) => (
                            <span
                              key={tag}
                              className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-gold/10 text-brand-gold border border-brand-gold/20"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
                        <span className="font-bold text-white">— {review.customerName}</span>
                        <span>{review.vehicle}</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
