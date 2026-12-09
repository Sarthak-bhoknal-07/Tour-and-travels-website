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

// 🚀 COMPONENTS MOVED OUTSIDE TO PREVENT REMOUNTING BUG ON MOBILE
const InputField = ({ label, name, type = "text", icon: Icon, placeholder, value, onChange, ...props }) => (
  <div className="relative group">
    <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-all duration-300 ${value || type === 'date' || type === 'time' ? 'opacity-0 scale-50 pointer-events-none' : 'opacity-40 group-focus-within:opacity-0 group-focus-within:scale-50'}`}>
      <Icon size={20} className="text-gray-900" />
    </div>
    <input
      {...props}
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoComplete="off"
      className={`w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-4 pr-4 transition-all duration-300 outline-none focus:border-brand-gold focus:bg-white focus:shadow-[0_0_20px_rgba(245,166,35,0.15)] placeholder:text-gray-400 placeholder:font-medium ${
        (type === 'date' || type === 'time') && !value ? 'text-gray-400 font-medium' : 'text-gray-900 font-bold'
      } ${value || type === 'date' || type === 'time' ? 'pl-6' : 'pl-12'}`}
    />
    <label className={`absolute left-4 -top-2.5 bg-white px-2 text-[10px] font-black uppercase tracking-widest text-brand-gold transition-all duration-300 ${value || type === 'date' || type === 'time' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
      {label}
    </label>
  </div>
);

const VehicleButton = ({ v, isSelected, onClick }) => (
  <button
    type="button"
    onClick={() => onClick(v.id)}
    className={`p-4 md:p-6 rounded-2xl md:rounded-[2rem] text-left border-2 md:border-4 transition-all duration-500 relative overflow-hidden group ${
      isSelected
        ? 'border-brand-gold bg-brand-gold/5 shadow-lg md:shadow-xl'
        : 'border-gray-50 bg-gray-50/50 hover:border-gray-200 hover:bg-white hover:shadow-md md:hover:shadow-lg'
    }`}
  >
    <div className="flex justify-between items-start mb-1 md:mb-2 relative z-10">
      <span className={`font-black text-lg md:text-xl tracking-tighter ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>{v.name}</span>
      {isSelected ? (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
          <div className="bg-brand-gold p-0.5 md:p-1 rounded-full shadow-lg shadow-brand-gold/30">
            <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5 text-white" />
          </div>
        </motion.div>
      ) : (
        <div className="w-5 h-5 md:w-7 md:h-7 rounded-full border-2 border-gray-200"></div>
      )}
    </div>
    <div className="flex flex-col gap-0.5">
        <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 relative z-10">{v.seats} Seater • {v.ac ? 'AC' : 'Non-AC'}</div>
        <div className="text-brand-gold font-black text-sm relative z-10">₹{v.rate}/km</div>
    </div>
    
    {isSelected && (
      <motion.div 
        layoutId="activeGlow"
        className="absolute inset-0 bg-gradient-to-br from-brand-gold/10 to-transparent pointer-events-none"
      />
    )}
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

  const [status, setStatus] = useState({ loading: false, success: false, emailSent: false, error: '' });

  useEffect(() => {
    if (selectedCar && vehicles.some((v) => v.id === selectedCar)) {
      setFormData((prev) => ({ ...prev, vehicle: selectedCar }));
    }
  }, [selectedCar]);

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
        to_name: 'Sandeep Dhumal',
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
            <span>✓</span> Notification Sent to Sandeep
          </p>
        ) : (
          <p className="text-amber-700 font-bold mb-8 flex items-center justify-center gap-2 bg-amber-50 py-2 px-4 rounded-full text-sm">
            <span>✓</span> Booking Saved (Email alert failed — please WhatsApp or call to confirm)
          </p>
        )}

        <p className="text-gray-500 mb-10 max-w-sm mx-auto font-medium leading-relaxed">
          Your premium journey starts here. Sandeep Dhumal will contact you within 15 minutes.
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
    <form onSubmit={handleSubmit} className="bg-white p-6 md:p-12 rounded-[2rem] md:rounded-[2.5rem] shadow-[0_40px_120px_rgba(0,0,0,0.15)] border-t-[10px] md:border-t-[12px] border-brand-gold relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold/5 rounded-full -translate-y-32 translate-x-32 blur-3xl"></div>
      
      <div className="mb-8 md:mb-12 text-center md:text-left relative z-10">
        <h2 className="text-3xl md:text-5xl font-heading font-black text-gray-900 mb-3 md:mb-4 tracking-tighter">
          Premium <span className="text-brand-gold italic">Booking</span>
        </h2>
        <div className="w-16 md:w-20 h-1 md:h-1.5 bg-brand-gold mx-auto md:mx-0 rounded-full mb-4 md:mb-6 shadow-[0_0_10px_rgba(245,166,35,0.5)]"></div>
        <p className="text-gray-400 font-bold uppercase tracking-[0.2em] text-[8px] md:text-[10px]">
          24/7 VIP Chauffeur Service • All India
        </p>
      </div>

      {status.error && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8 p-4 md:p-5 bg-red-50 border-2 border-red-100 rounded-xl md:rounded-2xl text-red-700 text-xs md:text-sm font-black flex items-center gap-3 md:gap-4 shadow-sm"
        >
          <div className="w-8 h-8 md:w-10 md:h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 text-lg">⚠️</div>
          {status.error}
        </motion.div>
      )}

      {/* Vehicle Selection */}
      <div className="mb-10 md:mb-12 relative z-10">
        <label className="block text-gray-900 font-black mb-4 md:mb-6 flex items-center gap-2 md:gap-3 text-[10px] md:text-sm uppercase tracking-[0.2em]">
          <Car className="w-4 h-4 md:w-5 md:h-5 text-brand-gold" /> 1. Select Vehicle Class
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
          {vehicles.map(v => (
            <VehicleButton 
              key={v.id} 
              v={v} 
              isSelected={formData.vehicle === v.id} 
              onClick={handleVehicleSelect} 
            />
          ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="relative z-10">
        <label className="block text-gray-900 font-black mb-4 md:mb-6 flex items-center gap-2 md:gap-3 text-[10px] md:text-sm uppercase tracking-[0.2em]">
          <Users className="w-4 h-4 md:w-5 md:h-5 text-brand-gold" /> 2. Trip Details
        </label>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <InputField label="Full Name" name="customerName" icon={Users} placeholder="Enter your full name" required value={formData.customerName} onChange={handleChange} />
          <InputField label="Mobile Number" name="mobileNumber" type="tel" icon={Phone} placeholder="10-digit mobile number" required value={formData.mobileNumber} onChange={handleChange} />
          <InputField label="Pickup From" name="pickupLocation" icon={MapPin} placeholder="Pickup area or city" required value={formData.pickupLocation} onChange={handleChange} />
          <InputField label="Drop Location" name="destination" icon={MapPin} placeholder="Destination city" required value={formData.destination} onChange={handleChange} />
          <InputField label="Journey Date" name="travelDate" type="date" icon={Calendar} min={today} required value={formData.travelDate} onChange={handleChange} />
          
          <div>
            <InputField label="Pickup Time" name="travelTime" type="time" icon={Clock} required value={formData.travelTime} onChange={handleChange} />
          </div>

          <div className="md:col-span-2">
            <div className="relative">
              <select
                name="passengers"
                value={formData.passengers}
                onChange={handleChange}
                className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl md:rounded-2xl py-3 md:py-4 pl-10 md:pl-12 pr-4 appearance-none outline-none focus:border-brand-gold transition-all text-gray-900 font-bold text-sm md:text-base"
              >
                {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20].map(num => (
                  <option key={num} value={num}>{num} Passenger{num > 1 ? 's' : ''}</option>
                ))}
              </select>
              <Users className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 md:w-5 md:h-5" />
              <label className="absolute left-4 -top-2 bg-white px-2 text-[8px] md:text-[10px] font-black uppercase tracking-widest text-brand-gold">
                No. of Passengers
              </label>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">▼</div>
            </div>
          </div>
        </div>

        <div className="mt-6 md:mt-8">
          <div className="relative">
            <textarea
              name="message"
              rows="3"
              value={formData.message}
              onChange={handleChange}
              className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl md:rounded-2xl py-3 md:py-4 px-4 md:px-6 outline-none focus:border-brand-gold transition-all text-gray-900 font-bold placeholder:text-gray-400 placeholder:font-medium text-sm md:text-base"
              placeholder="Any special requests? (e.g. luggage info, extra stops)"
            ></textarea>
            <label className={`absolute left-4 -top-2 bg-white px-2 text-[8px] md:text-[10px] font-black uppercase tracking-widest text-brand-gold transition-all duration-300 ${formData.message ? 'opacity-100' : 'opacity-0'}`}>
              Special Request
            </label>
          </div>
        </div>

        {/* New Luggage Field */}
        <div className="mt-6 md:mt-8 p-4 md:p-6 bg-gray-50 rounded-2xl border-2 border-gray-100">
          <label className="block text-gray-900 font-black mb-4 flex items-center gap-2 text-[10px] md:text-sm uppercase tracking-[0.2em]">
             Luggage Carrier Required
          </label>
          <div className="flex gap-4">
            {['Yes', 'No'].map((option) => (
              <label key={option} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="luggageCarrier"
                  value={option}
                  checked={formData.luggageCarrier === option}
                  onChange={handleChange}
                  className="accent-brand-gold w-4 h-4"
                />
                <span className="text-gray-700 font-bold">{option}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <motion.button
        whileHover={{ scale: 1.01, y: -1 }}
        whileTap={{ scale: 0.99 }}
        disabled={status.loading}
        type="submit"
        className={`w-full mt-8 md:mt-12 py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-white text-lg md:text-xl transition-all shadow-xl md:shadow-2xl flex items-center justify-center gap-3 md:gap-4 relative overflow-hidden group ${
          status.loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-brand-dark hover:shadow-brand-dark/30'
        }`}
      >
        <div className="absolute inset-0 bg-gold-gradient translate-y-[101%] group-hover:translate-y-0 transition-transform duration-500"></div>
        
        {status.loading ? (
          <>
            <div className="w-5 h-5 md:w-7 md:h-7 border-2 md:border-4 border-white/30 border-t-white rounded-full animate-spin" />
            <span className="relative z-10 text-sm md:text-base">Processing VIP Request...</span>
          </>
        ) : (
          <>
            <Send className="w-5 h-5 md:w-6 md:h-6 relative z-10 group-hover:text-brand-dark transition-colors duration-300" />
            <span className="relative z-10 group-hover:text-brand-dark transition-colors duration-300 uppercase tracking-widest text-sm md:text-base">Confirm Booking Now</span>
          </>
        )}
      </motion.button>
    </form>
  );
}
