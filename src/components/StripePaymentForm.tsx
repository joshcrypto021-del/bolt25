import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CreditCard, Lock, Shield, CheckCircle, AlertTriangle,
  Calendar, User, MapPin, Eye, EyeOff
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import toast from 'react-hot-toast';

interface PaymentFormProps {
  amount: string;
  sessionDetails: {
    therapistName: string;
    date: string;
    time: string;
  };
  onPaymentSuccess: (paymentData: any) => void;
  onCancel: () => void;
}

interface CardData {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
  zipCode: string;
}

function StripePaymentForm({ amount, sessionDetails, onPaymentSuccess, onCancel }: PaymentFormProps) {
  const { theme } = useTheme();
  const [cardData, setCardData] = useState<CardData>({
    number: '',
    expiry: '',
    cvc: '',
    name: '',
    zipCode: ''
  });
  const [showCvc, setShowCvc] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState<Partial<CardData>>({});
  const [saveCard, setSaveCard] = useState(false);

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  const validateCard = (): boolean => {
    const newErrors: Partial<CardData> = {};

    // Card number validation (simplified)
    const cleanNumber = cardData.number.replace(/\s/g, '');
    if (!cleanNumber || cleanNumber.length < 13 || cleanNumber.length > 19) {
      newErrors.number = 'Please enter a valid card number';
    }

    // Expiry validation
    if (!cardData.expiry || cardData.expiry.length !== 5) {
      newErrors.expiry = 'Please enter a valid expiry date';
    } else {
      const [month, year] = cardData.expiry.split('/');
      const currentYear = new Date().getFullYear() % 100;
      const currentMonth = new Date().getMonth() + 1;
      
      if (parseInt(month) < 1 || parseInt(month) > 12) {
        newErrors.expiry = 'Invalid month';
      } else if (parseInt(year) < currentYear || (parseInt(year) === currentYear && parseInt(month) < currentMonth)) {
        newErrors.expiry = 'Card has expired';
      }
    }

    // CVC validation
    if (!cardData.cvc || cardData.cvc.length < 3 || cardData.cvc.length > 4) {
      newErrors.cvc = 'Please enter a valid CVC';
    }

    // Name validation
    if (!cardData.name.trim()) {
      newErrors.name = 'Please enter the cardholder name';
    }

    // ZIP code validation
    if (!cardData.zipCode.trim()) {
      newErrors.zipCode = 'Please enter your ZIP code';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof CardData, value: string) => {
    let formattedValue = value;

    if (field === 'number') {
      formattedValue = formatCardNumber(value);
      if (formattedValue.replace(/\s/g, '').length > 16) return;
    } else if (field === 'expiry') {
      formattedValue = formatExpiry(value);
      if (formattedValue.length > 5) return;
    } else if (field === 'cvc') {
      formattedValue = value.replace(/[^0-9]/g, '');
      if (formattedValue.length > 4) return;
    } else if (field === 'zipCode') {
      formattedValue = value.replace(/[^0-9]/g, '');
      if (formattedValue.length > 5) return;
    }

    setCardData(prev => ({ ...prev, [field]: formattedValue }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const getCardType = (number: string) => {
    const cleanNumber = number.replace(/\s/g, '');
    if (cleanNumber.startsWith('4')) return 'Visa';
    if (cleanNumber.startsWith('5') || cleanNumber.startsWith('2')) return 'Mastercard';
    if (cleanNumber.startsWith('3')) return 'American Express';
    if (cleanNumber.startsWith('6')) return 'Discover';
    return 'Card';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateCard()) {
      toast.error('Please correct the errors in the form');
      return;
    }

    setIsProcessing(true);

    try {
      // Simulate Stripe payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Simulate successful payment
      const paymentData = {
        id: `pi_${Date.now()}`,
        amount: amount.replace('$', ''),
        currency: 'usd',
        status: 'succeeded',
        paymentMethod: {
          card: {
            brand: getCardType(cardData.number).toLowerCase(),
            last4: cardData.number.replace(/\s/g, '').slice(-4),
            expMonth: parseInt(cardData.expiry.split('/')[0]),
            expYear: parseInt('20' + cardData.expiry.split('/')[1])
          }
        },
        created: Math.floor(Date.now() / 1000)
      };

      onPaymentSuccess(paymentData);
      toast.success('Payment successful! Your session has been booked.');
    } catch (error) {
      toast.error('Payment failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`max-w-md w-full rounded-2xl shadow-2xl ${
          theme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <CreditCard className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl font-bold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-800'
            }`}>
              Secure Payment
            </h2>
            <p className={`text-sm ${
              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Complete your booking with {sessionDetails.therapistName}
            </p>
          </div>

          {/* Session Summary */}
          <div className={`p-4 rounded-lg mb-6 ${
            theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
          }`}>
            <h3 className={`font-semibold mb-2 ${
              theme === 'dark' ? 'text-white' : 'text-gray-800'
            }`}>
              Session Details
            </h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                  Therapist:
                </span>
                <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                  {sessionDetails.therapistName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                  Date & Time:
                </span>
                <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                  {sessionDetails.date} at {sessionDetails.time}
                </span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                  Total Amount:
                </span>
                <span className="text-green-600 text-lg">
                  {amount}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Card Number */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Card Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={cardData.number}
                  onChange={(e) => handleInputChange('number', e.target.value)}
                  placeholder="1234 5678 9012 3456"
                  className={`w-full px-4 py-3 pl-12 rounded-lg border ${
                    errors.number ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                  } ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white placeholder-gray-400'
                      : 'bg-white text-gray-900 placeholder-gray-500'
                  } focus:outline-none focus:ring-2 focus:ring-green-500`}
                />
                <CreditCard className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`} />
                {cardData.number && (
                  <span className={`absolute right-3 top-1/2 transform -translate-y-1/2 text-xs font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {getCardType(cardData.number)}
                  </span>
                )}
              </div>
              {errors.number && (
                <p className="text-red-500 text-xs mt-1">{errors.number}</p>
              )}
            </div>

            {/* Expiry and CVC */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Expiry Date
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={cardData.expiry}
                    onChange={(e) => handleInputChange('expiry', e.target.value)}
                    placeholder="MM/YY"
                    className={`w-full px-4 py-3 pl-10 rounded-lg border ${
                      errors.expiry ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                    } ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-white placeholder-gray-400'
                        : 'bg-white text-gray-900 placeholder-gray-500'
                    } focus:outline-none focus:ring-2 focus:ring-green-500`}
                  />
                  <Calendar className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`} />
                </div>
                {errors.expiry && (
                  <p className="text-red-500 text-xs mt-1">{errors.expiry}</p>
                )}
              </div>

              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  CVC
                </label>
                <div className="relative">
                  <input
                    type={showCvc ? 'text' : 'password'}
                    value={cardData.cvc}
                    onChange={(e) => handleInputChange('cvc', e.target.value)}
                    placeholder="123"
                    className={`w-full px-4 py-3 pl-10 pr-10 rounded-lg border ${
                      errors.cvc ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                    } ${
                      theme === 'dark'
                        ? 'bg-gray-700 text-white placeholder-gray-400'
                        : 'bg-white text-gray-900 placeholder-gray-500'
                    } focus:outline-none focus:ring-2 focus:ring-green-500`}
                  />
                  <Shield className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`} />
                  <button
                    type="button"
                    onClick={() => setShowCvc(!showCvc)}
                    className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}
                  >
                    {showCvc ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.cvc && (
                  <p className="text-red-500 text-xs mt-1">{errors.cvc}</p>
                )}
              </div>
            </div>

            {/* Cardholder Name */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Cardholder Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={cardData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="John Doe"
                  className={`w-full px-4 py-3 pl-10 rounded-lg border ${
                    errors.name ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                  } ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white placeholder-gray-400'
                      : 'bg-white text-gray-900 placeholder-gray-500'
                  } focus:outline-none focus:ring-2 focus:ring-green-500`}
                />
                <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`} />
              </div>
              {errors.name && (
                <p className="text-red-500 text-xs mt-1">{errors.name}</p>
              )}
            </div>

            {/* ZIP Code */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                ZIP Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={cardData.zipCode}
                  onChange={(e) => handleInputChange('zipCode', e.target.value)}
                  placeholder="12345"
                  className={`w-full px-4 py-3 pl-10 rounded-lg border ${
                    errors.zipCode ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                  } ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-white placeholder-gray-400'
                      : 'bg-white text-gray-900 placeholder-gray-500'
                  } focus:outline-none focus:ring-2 focus:ring-green-500`}
                />
                <MapPin className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`} />
              </div>
              {errors.zipCode && (
                <p className="text-red-500 text-xs mt-1">{errors.zipCode}</p>
              )}
            </div>

            {/* Save Card Option */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="saveCard"
                checked={saveCard}
                onChange={(e) => setSaveCard(e.target.checked)}
                className="w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 dark:focus:ring-green-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
              />
              <label htmlFor="saveCard" className={`text-sm ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Save card for future payments
              </label>
            </div>

            {/* Security Notice */}
            <div className={`p-3 rounded-lg ${
              theme === 'dark' ? 'bg-green-900/20 border border-green-800' : 'bg-green-50 border border-green-200'
            }`}>
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-green-600" />
                <span className={`text-sm font-medium ${
                  theme === 'dark' ? 'text-green-300' : 'text-green-800'
                }`}>
                  Your payment is secured by Stripe
                </span>
              </div>
              <p className={`text-xs mt-1 ${
                theme === 'dark' ? 'text-green-400' : 'text-green-700'
              }`}>
                256-bit SSL encryption • PCI DSS compliant • Your card details are never stored
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onCancel}
                disabled={isProcessing}
                className={`flex-1 py-3 rounded-lg font-medium transition-all duration-200 ${
                  theme === 'dark'
                    ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                } disabled:opacity-50`}
              >
                Cancel
              </motion.button>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={isProcessing}
                className="flex-1 py-3 bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-lg font-medium hover:from-green-600 hover:to-teal-600 transition-all duration-300 disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {isProcessing ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                    />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Pay {amount}</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>

          {/* Powered by Stripe */}
          <div className="text-center pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className={`text-xs ${
              theme === 'dark' ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Powered by <span className="font-semibold text-blue-600">Stripe</span> • 
              Trusted by millions worldwide
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default StripePaymentForm;