import { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import axios from 'axios';
import { motion } from 'framer-motion';
import { CheckCircle2, Car, Users, MapPin, Calendar, Clock, MessageSquare, Phone, Send } from 'lucide-react';
import { vehicles } from '../data/vehicles';

const formatTime12Hour = (time24) => {
  if (!time24 || !time24.includes(':')) return time24;
  const [hourStr, minute] = time24.split(':');
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return time24;
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
};

const VEHICLE_CATEGORIES = [
  { id: 'SUV', label: 'SUV', match: (v) => v.type === 'SUV' },
  { id: 'SEDAN', label: 'Sedan', match: (v) => v.type === 'Sedan' || v.type === 'Hatchback' },
  { id: 'TRAVELLER', label: 'Traveller', match: (v) => v.type === 'Tempo' },
];

const getCategoryForVehicle = (vehicleId) => {
  const found = vehicles.find((v) => v.id === vehicleId);
  if (!found) return 'SUV';
  const cat = VEHICLE_CATEGORIES.find((c) => c.match(found));
  return cat ? cat.id : 'SUV';
};

// 🚀 COMPONENTS MOVED OUTSIDE TO PREVENT REMOUNTING BUG ON MOBILE
const InputField = ({ label, name, type = "text", icon: Icon, placeholder, value, onChange, ...props }) => (
  <div className="relative group">
    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${value || type === 'date' || type === 'time' ? 'opacity-0 scale-50 pointer-events-none' : 'opacity-40 group-focus-within:opacity-0 group-focus-within:scale-50'}`}>
      <Icon size={16} className="text-gray-900" />
    </div>
    <input
      {...props}
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoComplete="off"
      className={`w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 pr-3 text-xs md:text-sm transition-all duration-300 outline-none focus:border-brand-gold focus:bg-white focus:shadow-[0_0_15px_rgba(245,166,35,0.12)] placeholder:text-gray-400 placeholder:font-medium ${
        (type === 'date' || type === 'time') && !value ? 'text-gray-400 font-medium' : 'text-gray-900 font-bold'
      } ${value || type === 'date' || type === 'time' ? 'pl-3.5' : 'pl-9'}`}
    />
    <label className={`absolute left-3 -top-2 bg-white px-1.5 text-[9px] font-black uppercase tracking-widest text-brand-gold transition-all duration-300 ${value || type === 'date' || type === 'time' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'}`}>
      {label}
    </label>
  </div>
);

const VehicleButton = ({ v, isSelected, onClick }) => (
  <button
    type="button"
    onClick={() => onClick(v.id)}
    className={`p-3 rounded-xl text-left border-2 transition-all duration-300 relative overflow-hidden group ${
      isSelected
        ? 'border-brand-gold bg-brand-gold/10 shadow-md'
        : 'border-gray-100 bg-gray-50/70 hover:border-gray-200 hover:bg-white'
    }`}
  >
    <div className="flex justify-between items-center gap-2 relative z-10">
      <span className={`font-black text-xs md:text-sm tracking-tight leading-tight ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>{v.name}</span>
      {isSelected ? (
        <div className="bg-brand-gold p-0.5 rounded-full shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
        </div>
      ) : (
        <div className="w-4 h-4 rounded-full border-2 border-gray-200 shrink-0"></div>
      )}
    </div>
    <div className="flex items-center justify-between mt-1 relative z-10">
      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{v.seats} • {v.ac ? 'AC' : 'Non-AC'}</span>
      <span className="text-brand-gold font-black text-xs">₹{v.rate}/km</span>
    </div>
  </button>
);

export default function BookingForm({ selectedCar = 'ERTIGA' }) {
  const [formData, setFormData] = useState({
    customerName: '',
    mobileNumber: '',
    pickupLocation: '',
    destination: '',
    travelDate: '',
    travelTime: '',
    vehicle: selectedCar,
    passengers: 1,
    message: '',
    luggageCarrier: 'No'
  });

  const [activeCategory, setActiveCategory] = useState(() => getCategoryForVehicle(selectedCar));
  const [status, setStatus] = useState({ loading: false, success: false, emailSent: false, error: '' });

  useEffect(() => {
    if (selectedCar && vehicles.some((v) => v.id === selectedCar)) {
      setFormData((prev) => ({ ...prev, vehicle: selectedCar }));
      setActiveCategory(getCategoryForVehicle(selectedCar));
    }
  }, [selectedCar]);

  const handleCategoryChange = (catId) => {
    setActiveCategory(catId);
    const cat = VEHICLE_CATEGORIES.find((c) => c.id === catId);
    const currentVehicle = vehicles.find((v) => v.id === formData.vehicle);
    if (cat && currentVehicle && !cat.match(currentVehicle)) {
      const firstInCat = vehicles.find(cat.match);
      if (firstInCat) {
        setFormData((prev) => ({ ...prev, vehicle: firstInCat.id }));
      }
    }
  };

  const visibleVehicles = vehicles.filter(
    (VEHICLE_CATEGORIES.find((c) => c.id === activeCategory) || VEHICLE_CATEGORIES[0]).match
  );

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleVehicleSelect = (val) => {
    setFormData({ ...formData, vehicle: val });
  };

  const validateForm = () => {
    if (formData.customerName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    const cleanPhone = formData.mobileNumber.replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(cleanPhone)) {
      return 'Please enter a valid 10-digit mobile number.';
    }
    if (formData.pickupLocation.trim().length < 2) {
      return 'Please enter a valid pickup location.';
    }
    if (formData.destination.trim().length < 2) {
      return 'Please enter a valid drop location.';
    }
    if (!formData.travelDate) {
      return 'Please select a journey date.';
    }
    const todayStr = new Date().toISOString().split('T')[0];
    if (formData.travelDate < todayStr) {
      return 'Journey date cannot be in the past.';
    }
    if (!formData.travelTime) {
      return 'Please select a pickup time.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status.loading) return;

    const validationError = validateForm();
    if (validationError) {
      setStatus({ loading: false, success: false, emailSent: false, error: validationError });
      return;
    }

    setStatus({ loading: true, success: false, emailSent: false, error: '' });

    const selectedVehicle = vehicles.find((v) => v.id === formData.vehicle) || vehicles[0];
    const formattedTime = formatTime12Hour(formData.travelTime);
    const cleanPhone = formData.mobileNumber.replace(/\D/g, '').slice(-10);
    const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '');
    const emailServiceId = import.meta.env.VITE_EMAILJS_SERVICE_ID?.trim() || 'service_but5dkd';
    const emailTemplateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID?.trim() || 'template_arg2jfb';
    const emailPublicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY?.trim() || 'R7npt3gGO9SQky_eT';

    let dbSaved = false;
    let emailSent = false;

    // 1. Save to Database via Backend (if VITE_API_URL is configured)
    if (apiBaseUrl) {
      const backendData = {
        customerName: formData.customerName.trim(),
        mobileNumber: cleanPhone,
        pickupLocation: formData.pickupLocation.trim(),
        destination: formData.destination.trim(),
        travelDate: formData.travelDate,
        travelTime: formattedTime,
        vehicle: `${selectedVehicle.name} (₹${selectedVehicle.rate}/km)`,
        passengers: Number(formData.passengers),
        luggageCarrier: formData.luggageCarrier,
        message: formData.message.trim(),
      };

      try {
        await axios.post(`${apiBaseUrl}/api/bookings`, backendData, { timeout: 10000 });
        dbSaved = true;
      } catch (dbError) {
        console.error('Database Sync Error:', dbError);
      }
    }

    // 2. Send Email Notification via EmailJS (if configured)
    if (emailServiceId && emailTemplateId && emailPublicKey) {
      const templateParams = {
        to_name: 'Sandip Dhumal',
        from_name: formData.customerName.trim(),
        customer_phone: cleanPhone,
        pickup: formData.pickupLocation.trim(),
        destination: formData.destination.trim(),
        date: formData.travelDate,
        time: formattedTime,
        vehicle: `${selectedVehicle.name} (${selectedVehicle.seats} Seater, ₹${selectedVehicle.rate}/km)`,
        passengers: formData.passengers.toString(),
        message: formData.message.trim() || 'No special request',
        luggage_carrier: formData.luggageCarrier,
        booking_time: new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      };

      try {
        await emailjs.send(
          emailServiceId,
          emailTemplateId,
          templateParams,
          emailPublicKey
        );
        emailSent = true;
      } catch (emailError) {
        console.error('EmailJS Error:', emailError);
      }
    }

    if (dbSaved || emailSent) {
      setStatus({ loading: false, success: true, emailSent, error: '' });
      setFormData({
        customerName: '',
        mobileNumber: '',
        pickupLocation: '',
        destination: '',
        travelDate: '',
        travelTime: '',
        vehicle: 'ERTIGA',
        passengers: 1,
        message: '',
        luggageCarrier: 'No'
      });
    } else {
      setStatus({
        loading: false,
        success: false,
        emailSent: false,
        error: 'Unable to submit online right now. Please call or WhatsApp us directly: +91 7057053550'
      });
    }
  };

  const today = new Date().toISOString().split('T')[0];

  if (status.success) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white p-10 rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.1)] text-center border-t-8 border-brand-gold relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/5 rounded-full -translate-y-16 translate-x-16"></div>
        
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1, rotate: 360 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="flex justify-center mb-8"
        >
          <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center border-4 border-green-100 shadow-xl">
            <CheckCircle2 className="w-14 h-14 text-green-600" />
          </div>
        </motion.div>

        <h2 className="text-4xl font-heading font-black text-gray-900 mb-4">Success!</h2>
        
        {status.emailSent ? (
          <p className="text-green-700 font-bold mb-8 flex items-center justify-center gap-2 bg-green-50 py-2 rounded-full">
            <span>✓</span> Notification Sent to Sandip
          </p>
        ) : (
          <p className="text-amber-700 font-bold mb-8 flex items-center justify-center gap-2 bg-amber-50 py-2 px-4 rounded-full text-sm">
            <span>✓</span> Booking Saved (Email alert failed — please WhatsApp or call to confirm)
          </p>
        )}

        <p className="text-gray-500 mb-10 max-w-sm mx-auto font-medium leading-relaxed">
          Your premium journey starts here. Sandip Dhumal will contact you within 15 minutes.
        </p>

        <div className="flex flex-col gap-4">
          <motion.a
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            href="https://wa.me/917057053550"
            className="flex items-center justify-center gap-3 bg-[#25D366] text-white py-5 rounded-2xl font-black text-lg hover:shadow-[0_15px_30px_rgba(37,211,102,0.3)] transition-all"
          >
            <MessageSquare className="w-6 h-6" />
            Message on WhatsApp
          </motion.a>
          <motion.a
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            href="tel:7057053550"
            className="flex items-center justify-center gap-3 bg-brand-dark text-white py-5 rounded-2xl font-black text-lg hover:shadow-[0_15px_30px_rgba(0,0,0,0.3)] transition-all"
          >
            <Phone className="w-6 h-6" />
            Direct Call Support
          </motion.a>
        </div>

        <button
          onClick={() => setStatus({ loading: false, success: false, emailSent: false, error: '' })}
          className="mt-10 text-gray-400 hover:text-brand-gold text-xs font-black tracking-widest uppercase transition-colors"
        >
          New Booking Request
        </button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 md:p-7 rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.18)] border-t-[8px] border-brand-gold relative overflow-hidden">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 relative z-10">
        <div>
          <h2 className="text-2xl md:text-3xl font-heading font-black text-gray-900 tracking-tighter">
            Premium <span className="text-brand-gold italic">Booking</span>
          </h2>
          <p className="text-gray-400 font-bold uppercase tracking-[0.18em] text-[9px]">
            24/7 VIP Chauffeur Service • All India
          </p>
        </div>

        {/* Vehicle Category Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-xl gap-1">
          {VEHICLE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                activeCategory === cat.id
                  ? 'bg-brand-dark text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {status.error && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold flex items-center gap-2.5"
        >
          <span>⚠️</span>
          {status.error}
        </motion.div>
      )}

      {/* Compact Vehicle Selection */}
      <div className="mb-4 relative z-10">
        <div className={`grid gap-2.5 ${visibleVehicles.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {visibleVehicles.map(v => (
            <VehicleButton 
              key={v.id} 
              v={v} 
              isSelected={formData.vehicle === v.id} 
              onClick={handleVehicleSelect} 
            />
          ))}
        </div>
      </div>

      {/* Compact Form Fields */}
      <div className="relative z-10 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <InputField label="Full Name" name="customerName" icon={Users} placeholder="Full Name *" required value={formData.customerName} onChange={handleChange} />
          <InputField label="Mobile Number" name="mobileNumber" type="tel" icon={Phone} placeholder="10-digit Mobile *" required value={formData.mobileNumber} onChange={handleChange} />
          <InputField label="Pickup From" name="pickupLocation" icon={MapPin} placeholder="Pickup Location *" required value={formData.pickupLocation} onChange={handleChange} />
          <InputField label="Drop Location" name="destination" icon={MapPin} placeholder="Drop Location *" required value={formData.destination} onChange={handleChange} />
          <InputField label="Journey Date" name="travelDate" type="date" icon={Calendar} min={today} required value={formData.travelDate} onChange={handleChange} />
          <InputField label="Pickup Time" name="travelTime" type="time" icon={Clock} required value={formData.travelTime} onChange={handleChange} />

          <div className="relative">
            <select
              name="passengers"
              value={formData.passengers}
              onChange={handleChange}
              className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 pl-9 pr-7 appearance-none outline-none focus:border-brand-gold transition-all text-gray-900 font-bold text-xs md:text-sm"
            >
              {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20].map(num => (
                <option key={num} value={num}>{num} Passenger{num > 1 ? 's' : ''}</option>
              ))}
            </select>
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <label className="absolute left-3 -top-2 bg-white px-1.5 text-[9px] font-black uppercase tracking-widest text-brand-gold">
              Passengers
            </label>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-[10px]">▼</div>
          </div>

          <div className="flex items-center justify-between bg-gray-50 border-2 border-gray-100 rounded-xl px-3 py-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">Carrier:</span>
            <div className="flex items-center gap-3">
              {['Yes', 'No'].map((option) => (
                <label key={option} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="luggageCarrier"
                    value={option}
                    checked={formData.luggageCarrier === option}
                    onChange={handleChange}
                    className="accent-brand-gold w-3.5 h-3.5"
                  />
                  <span className="text-gray-800 font-bold text-xs">{option}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="relative">
          <textarea
            name="message"
            rows="2"
            value={formData.message}
            onChange={handleChange}
            className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 px-3.5 outline-none focus:border-brand-gold focus:bg-white transition-all text-gray-900 font-bold placeholder:text-gray-400 placeholder:font-medium text-xs md:text-sm resize-none"
            placeholder="Special requests (e.g. luggage info, extra stops)"
          ></textarea>
          <label className={`absolute left-3 -top-2 bg-white px-1.5 text-[9px] font-black uppercase tracking-widest text-brand-gold transition-all duration-300 ${formData.message ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
            Special Request
          </label>
        </div>
      </div>

      <motion.button
        whileHover={{ scale: 1.01, y: -1 }}
        whileTap={{ scale: 0.99 }}
        disabled={status.loading}
        type="submit"
        className={`w-full mt-4 py-3.5 rounded-2xl font-black text-white text-sm transition-all shadow-lg flex items-center justify-center gap-2.5 relative overflow-hidden group ${
          status.loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-brand-dark hover:shadow-brand-dark/30'
        }`}
      >
        <div className="absolute inset-0 bg-gold-gradient translate-y-[101%] group-hover:translate-y-0 transition-transform duration-500"></div>
        
        {status.loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span className="relative z-10 text-xs uppercase tracking-widest">Processing Request...</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4 relative z-10 group-hover:text-brand-dark transition-colors duration-300" />
            <span className="relative z-10 group-hover:text-brand-dark transition-colors duration-300 uppercase tracking-widest text-xs">Confirm Booking Now</span>
          </>
        )}
      </motion.button>
    </form>
  );
}
