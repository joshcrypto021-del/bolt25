import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, Clock, Video, Star, MapPin, Award, 
  Filter, Search, ChevronLeft, ChevronRight, User,
  CheckCircle, Heart, Shield, DollarSign, Phone,
  MessageSquare, Eye, CreditCard
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import StripePaymentForm from '../components/StripePaymentForm';
import toast from 'react-hot-toast';
import { trackPayment, trackSessionStart } from '../utils/analyticsManager';

interface Therapist {
  id: string;
  name: string;
  title: string;
  specialization: string;
  experience: number;
  rating: number;
  reviewCount: number;
  hourlyRate: number;
  location: string;
  avatar: string;
  verified: boolean;
  nextAvailable: string;
  bio: string;
  languages: string[];
}

interface TimeSlot {
  time: string;
  available: boolean;
}

interface BookingData {
  therapist: Therapist;
  date: string;
  time: string;
  sessionType: 'video' | 'phone';
  amount: string;
}

function BookingPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [sessionType, setSessionType] = useState<'video' | 'phone'>('video');
  const [showPayment, setShowPayment] = useState(false);
  const [bookingData, setBookingData] = useState<BookingData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSpecialization, setFilterSpecialization] = useState('all');
  const [currentWeek, setCurrentWeek] = useState(0);

  const [therapists, setTherapists] = useState<Therapist[]>([
    {
      id: '1',
      name: 'Dr. Sarah Smith',
      title: 'Licensed Clinical Psychologist',
      specialization: 'Anxiety & Depression',
      experience: 8,
      rating: 4.9,
      reviewCount: 127,
      hourlyRate: 120,
      location: 'Online',
      avatar: 'https://images.pexels.com/photos/5327580/pexels-photo-5327580.jpeg?auto=compress&cs=tinysrgb&w=150',
      verified: true,
      nextAvailable: 'Today, 2:00 PM',
      bio: 'Specializing in cognitive behavioral therapy with over 8 years of experience helping clients overcome anxiety and depression.',
      languages: ['English', 'Spanish']
    },
    {
      id: '2',
      name: 'Dr. Michael Chen',
      title: 'Licensed Marriage & Family Therapist',
      specialization: 'Couples & Family Therapy',
      experience: 12,
      rating: 4.8,
      reviewCount: 89,
      hourlyRate: 140,
      location: 'Online',
      avatar: 'https://images.pexels.com/photos/5327921/pexels-photo-5327921.jpeg?auto=compress&cs=tinysrgb&w=150',
      verified: true,
      nextAvailable: 'Tomorrow, 10:00 AM',
      bio: 'Experienced in helping couples and families build stronger relationships through evidence-based therapeutic approaches.',
      languages: ['English', 'Mandarin']
    },
    {
      id: '3',
      name: 'Dr. Emily Rodriguez',
      title: 'Licensed Clinical Social Worker',
      specialization: 'Trauma & PTSD',
      experience: 6,
      rating: 4.7,
      reviewCount: 156,
      hourlyRate: 110,
      location: 'Online',
      avatar: 'https://images.pexels.com/photos/5327647/pexels-photo-5327647.jpeg?auto=compress&cs=tinysrgb&w=150',
      verified: true,
      nextAvailable: 'Today, 4:00 PM',
      bio: 'Specialized in trauma-informed care and EMDR therapy, helping clients heal from traumatic experiences.',
      languages: ['English', 'Spanish']
    }
  ]);

  useEffect(() => {
    // Load therapists from localStorage
    const savedTherapists = localStorage.getItem('mindcare_therapists');
    if (savedTherapists) {
      const parsed = JSON.parse(savedTherapists);
      setTherapists(parsed);
    }
  }, []);

  const generateTimeSlots = (date: string): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const startHour = 9;
    const endHour = 17;
    
    for (let hour = startHour; hour < endHour; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`;
      const available = Math.random() > 0.3; // 70% chance of being available
      slots.push({ time, available });
    }
    
    return slots;
  };

  const getWeekDates = (weekOffset: number = 0) => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + (weekOffset * 7));
    
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      dates.push({
        date: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        isPast: date < today
      });
    }
    return dates;
  };

  const weekDates = getWeekDates(currentWeek);
  const timeSlots = generateTimeSlots(selectedDate);

  const handleBookSession = () => {
    if (!selectedTherapist || !selectedDate || !selectedTime) {
      toast.error('Please select a therapist, date, and time');
      return;
    }

    const booking: BookingData = {
      therapist: selectedTherapist,
      date: selectedDate,
      time: selectedTime,
      sessionType,
      amount: `$${selectedTherapist.hourlyRate}`
    };

    setBookingData(booking);
    setShowPayment(true);
  };

  const handlePaymentSuccess = (paymentData: any) => {
    if (!bookingData) return;

    // Create booking record
    const newBooking = {
      id: Date.now().toString(),
      patientId: user?.id,
      patientName: user?.name,
      patientEmail: user?.email,
      therapistId: bookingData.therapist.id,
      therapistName: bookingData.therapist.name,
      date: bookingData.date,
      time: bookingData.time,
      sessionType: bookingData.sessionType,
      amount: bookingData.amount,
      status: 'pending_confirmation',
      paymentId: paymentData.id,
      paymentStatus: 'completed',
      createdAt: new Date().toISOString(),
      notes: `Session booked via ${bookingData.sessionType} call`
    };

    // Save to localStorage
    const existingBookings = JSON.parse(localStorage.getItem('mindcare_bookings') || '[]');
    const updatedBookings = [...existingBookings, newBooking];
    localStorage.setItem('mindcare_bookings', JSON.stringify(updatedBookings));

    // Track payment and session start
    trackPayment({
      patientId: user?.id,
      therapistId: bookingData.therapist.id,
      amount: bookingData.amount,
      sessionType: bookingData.sessionType
    });

    trackSessionStart({
      patientId: user?.id,
      therapistId: bookingData.therapist.id,
      sessionType: bookingData.sessionType,
      duration: 50 // Standard session duration
    });

    // Dispatch custom event for real-time updates
    window.dispatchEvent(new CustomEvent('mindcare-data-updated'));

    setShowPayment(false);
    setBookingData(null);
    setSelectedTherapist(null);
    setSelectedTime('');
    
    toast.success('Session booked successfully! You will receive a confirmation email shortly.');
  };

  const filteredTherapists = therapists.filter(therapist => {
    const matchesSearch = therapist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         therapist.specialization.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSpecialization = filterSpecialization === 'all' || 
                                 therapist.specialization.toLowerCase().includes(filterSpecialization.toLowerCase());
    return matchesSearch && matchesSpecialization;
  });

  const specializations = ['all', 'anxiety', 'depression', 'couples', 'trauma', 'addiction'];

  return (
    <div className={`h-screen flex flex-col ${
      theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-blue-50 to-teal-50'
    }`}>
      <div className="flex-1 overflow-y-auto p-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4"
        >
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            Video Therapy Sessions
          </h1>
          <p className={`text-base ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Connect with licensed therapists through secure, encrypted video calls
          </p>
        </motion.div>

        {/* Search and Filter */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`mb-4 p-4 rounded-xl shadow-lg ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}
        >
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1">
              <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
              }`} />
              <input
                type="text"
                placeholder="Search therapists by name or specialization..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } focus:outline-none focus:ring-2 focus:ring-purple-500`}
              />
            </div>
            <select
              value={filterSpecialization}
              onChange={(e) => setFilterSpecialization(e.target.value)}
              className={`px-4 py-2 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
              } focus:outline-none focus:ring-2 focus:ring-purple-500`}
            >
              {specializations.map(spec => (
                <option key={spec} value={spec}>
                  {spec === 'all' ? 'All Specializations' : spec.charAt(0).toUpperCase() + spec.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </motion.div>

        {/* Therapists Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {filteredTherapists.map((therapist, index) => (
            <motion.div
              key={therapist.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className={`p-4 rounded-xl shadow-lg cursor-pointer transition-all duration-300 ${
                selectedTherapist?.id === therapist.id
                  ? 'ring-2 ring-purple-500 bg-purple-50 dark:bg-purple-900/20'
                  : theme === 'dark' 
                  ? 'bg-gray-800 hover:bg-gray-700' 
                  : 'bg-white hover:shadow-xl'
              }`}
              onClick={() => setSelectedTherapist(therapist)}
            >
              <div className="flex items-start space-x-4 mb-4">
                <div className="relative">
                  <img
                    src={therapist.avatar}
                    alt={therapist.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                  {therapist.verified && (
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <Shield className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className={`font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    {therapist.name}
                  </h3>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {therapist.title}
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-800'
                      }`}>
                        {therapist.rating}
                      </span>
                      <span className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        ({therapist.reviewCount})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2">
                  <Award className="w-4 h-4 text-purple-500" />
                  <span className={`text-sm ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {therapist.experience} years experience
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-blue-500" />
                  <span className={`text-sm ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {therapist.location}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4 text-green-500" />
                  <span className={`text-sm font-semibold text-green-600`}>
                    ${therapist.hourlyRate}/session
                  </span>
                </div>
              </div>

              <div className="mb-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  theme === 'dark' ? 'bg-purple-900/50 text-purple-300' : 'bg-purple-100 text-purple-700'
                }`}>
                  {therapist.specialization}
                </span>
              </div>

              <p className={`text-sm mb-4 ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {therapist.bio.substring(0, 100)}...
              </p>

              <div className="flex items-center justify-between">
                <span className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Next: {therapist.nextAvailable}
                </span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-300 text-sm font-medium"
                >
                  Select
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Booking Interface */}
        <AnimatePresence>
          {selectedTherapist && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className={`p-6 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className={`text-xl font-bold ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Book Session with {selectedTherapist.name}
                </h3>
                <button
                  onClick={() => setSelectedTherapist(null)}
                  className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  ×
                </button>
              </div>

              {/* Session Type Selection */}
              <div className="mb-6">
                <h4 className={`text-lg font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Session Type
                </h4>
                <div className="flex space-x-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSessionType('video')}
                    className={`flex-1 p-4 rounded-lg border-2 transition-all duration-200 ${
                      sessionType === 'video'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <Video className={`w-6 h-6 mx-auto mb-2 ${
                      sessionType === 'video' ? 'text-purple-500' : 'text-gray-500'
                    }`} />
                    <h5 className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Video Call
                    </h5>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Face-to-face therapy session
                    </p>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSessionType('phone')}
                    className={`flex-1 p-4 rounded-lg border-2 transition-all duration-200 ${
                      sessionType === 'phone'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    <Phone className={`w-6 h-6 mx-auto mb-2 ${
                      sessionType === 'phone' ? 'text-purple-500' : 'text-gray-500'
                    }`} />
                    <h5 className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Phone Call
                    </h5>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Audio-only therapy session
                    </p>
                  </motion.button>
                </div>
              </div>

              {/* Date Selection */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`text-lg font-semibold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    Select Date
                  </h4>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setCurrentWeek(prev => prev - 1)}
                      className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCurrentWeek(prev => prev + 1)}
                      className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {weekDates.map((date) => (
                    <motion.button
                      key={date.date}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => !date.isPast && setSelectedDate(date.date)}
                      disabled={date.isPast}
                      className={`p-3 rounded-lg text-center transition-all duration-200 ${
                        selectedDate === date.date
                          ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                          : date.isPast
                          ? 'opacity-50 cursor-not-allowed'
                          : date.isToday
                          ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400'
                          : theme === 'dark'
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <div className="text-xs font-medium">{date.dayName}</div>
                      <div className="text-lg font-bold">{date.dayNumber}</div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Time Selection */}
              {selectedDate && (
                <div className="mb-6">
                  <h4 className={`text-lg font-semibold mb-3 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    Available Times
                  </h4>
                  <div className="grid grid-cols-4 gap-2">
                    {timeSlots.map((slot) => (
                      <motion.button
                        key={slot.time}
                        whileHover={{ scale: slot.available ? 1.05 : 1 }}
                        whileTap={{ scale: slot.available ? 0.95 : 1 }}
                        onClick={() => slot.available && setSelectedTime(slot.time)}
                        disabled={!slot.available}
                        className={`p-3 rounded-lg text-center transition-all duration-200 ${
                          selectedTime === slot.time
                            ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                            : slot.available
                            ? theme === 'dark'
                              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            : 'opacity-50 cursor-not-allowed bg-gray-200 dark:bg-gray-700 text-gray-400'
                        }`}
                      >
                        <Clock className="w-4 h-4 mx-auto mb-1" />
                        <div className="text-sm font-medium">{slot.time}</div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {/* Book Button */}
              {selectedDate && selectedTime && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center"
                >
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleBookSession}
                    className="px-8 py-4 bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-3 mx-auto"
                  >
                    <CreditCard className="w-5 h-5" />
                    <span>Book Session - ${selectedTherapist.hourlyRate}</span>
                  </motion.button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stripe Payment Modal */}
        {showPayment && bookingData && (
          <StripePaymentForm
            amount={bookingData.amount}
            sessionDetails={{
              therapistName: bookingData.therapist.name,
              date: new Date(bookingData.date).toLocaleDateString(),
              time: bookingData.time
            }}
            onPaymentSuccess={handlePaymentSuccess}
            onCancel={() => {
              setShowPayment(false);
              setBookingData(null);
            }}
          />
        )}
      </div>
    </div>
  );
}

export default BookingPage;