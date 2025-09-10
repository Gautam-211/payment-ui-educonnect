import React, { useState } from 'react';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import { ArrowLeft, CheckCircle, XCircle, CreditCard, Loader } from 'lucide-react';
import axios from 'axios';

interface Course {
  id: number;
  name: string;
  price: number;
  currency: string;
}

interface PaymentFormProps {
  course: Course;
  onBack: () => void;
  clientSecret: string;
}

interface PaymentStatus {
  status: 'succeeded' | 'failed' | 'processing' | 'requires_action';
  paymentIntentId?: string;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ course, onBack, clientSecret }) => {
  const stripe = useStripe();
  const elements = useElements();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);
  const [error, setError] = useState<string>('');
  const [verificationComplete, setVerificationComplete] = useState(false);

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#374151',
        fontFamily: '"Inter", system-ui, sans-serif',
        '::placeholder': {
          color: '#9CA3AF',
        },
        iconColor: '#6B7280',
      },
      invalid: {
        color: '#EF4444',
        iconColor: '#EF4444',
      },
    },
    hidePostalCode: true,
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  const verifyPayment = async (paymentIntentId: string) => {
    try {
      const response = await axios.get(`http://localhost:8080/api/payments/${paymentIntentId}`);
      const verificationData = response.data;
      
      if (verificationData.status === 'succeeded') {
        setVerificationComplete(true);
      }
      
      return verificationData;
    } catch (err) {
      console.error('Payment verification error:', err);
      return null;
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      setError('Stripe has not loaded yet. Please try again.');
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setError('Card element not found. Please refresh and try again.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setPaymentStatus(null);

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
        },
      });

      if (stripeError) {
        setError(stripeError.message || 'Payment failed. Please try again.');
        setPaymentStatus({ status: 'failed' });
      } else if (paymentIntent) {
        setPaymentStatus({
          status: paymentIntent.status as PaymentStatus['status'],
          paymentIntentId: paymentIntent.id,
        });

        if (paymentIntent.status === 'succeeded') {
          // Verify payment with backend
          await verifyPayment(paymentIntent.id);
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      setPaymentStatus({ status: 'failed' });
      console.error('Payment processing error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusIcon = () => {
    if (paymentStatus?.status === 'succeeded') {
      return <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />;
    }
    if (paymentStatus?.status === 'failed') {
      return <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />;
    }
    if (isProcessing) {
      return (
        <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center">
          <Loader className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      );
    }
    return null;
  };

  const getStatusMessage = () => {
    if (paymentStatus?.status === 'succeeded') {
      return {
        title: verificationComplete ? 'Payment Confirmed!' : 'Payment Successful!',
        subtitle: verificationComplete 
          ? 'Your enrollment has been confirmed. Welcome to the course!'
          : 'Your payment has been processed successfully.',
        color: 'text-green-800'
      };
    }
    if (paymentStatus?.status === 'failed') {
      return {
        title: 'Payment Failed',
        subtitle: 'Your payment could not be processed. Please try again.',
        color: 'text-red-800'
      };
    }
    if (isProcessing) {
      return {
        title: 'Processing Payment...',
        subtitle: 'Please wait while we securely process your payment.',
        color: 'text-blue-800'
      };
    }
    return null;
  };

  const statusInfo = getStatusMessage();

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
        <div className="flex items-center mb-3">
          <button
            onClick={onBack}
            className="mr-4 p-2 hover:bg-white/20 rounded-lg transition-colors"
            disabled={isProcessing}
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="bg-white/20 rounded-full p-3">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
        </div>
        <h1 className="text-xl font-bold text-white">
          Complete Payment
        </h1>
        <p className="text-blue-100 text-sm mt-1">
          {course.name} • {formatPrice(course.price, course.currency)}
        </p>
      </div>

      <div className="px-8 py-6">
        {/* Status Display */}
        {(paymentStatus || isProcessing) && (
          <div className="text-center mb-8">
            {getStatusIcon()}
            {statusInfo && (
              <div>
                <h3 className={`text-lg font-semibold ${statusInfo.color} mb-2`}>
                  {statusInfo.title}
                </h3>
                <p className="text-gray-600 text-sm">
                  {statusInfo.subtitle}
                </p>
                {paymentStatus?.paymentIntentId && (
                  <p className="text-xs text-gray-500 mt-3">
                    Payment ID: {paymentStatus.paymentIntentId}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Payment Form */}
        {!paymentStatus && !isProcessing && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Card Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Payment Information
              </label>
              <div className="border border-gray-300 rounded-lg p-4 bg-gray-50 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                <CardElement options={cardElementOptions} />
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                  <p className="text-red-800 text-sm">{error}</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!stripe || isProcessing}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] disabled:scale-100 disabled:cursor-not-allowed shadow-lg"
            >
              {isProcessing ? (
                <div className="flex items-center justify-center space-x-2">
                  <Loader className="w-5 h-5 animate-spin" />
                  <span>Processing...</span>
                </div>
              ) : (
                <span>Complete Payment - {formatPrice(course.price, course.currency)}</span>
              )}
            </button>

            {/* Security Notice */}
            <div className="text-center">
              <p className="text-xs text-gray-500 leading-relaxed">
                Your payment information is encrypted and processed securely through Stripe.
                We never store your card details on our servers.
              </p>
            </div>
          </form>
        )}

        {/* Success Actions */}
        {paymentStatus?.status === 'succeeded' && verificationComplete && (
          <div className="flex flex-col space-y-4">
            <button 
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
              onClick={() => window.location.href = '/dashboard'}
            >
              Access Your Course
            </button>
            <button 
              onClick={onBack}
              className="w-full text-gray-600 hover:text-gray-800 font-medium py-2 transition-colors"
            >
              Back to Courses
            </button>
          </div>
        )}

        {/* Failed Payment Actions */}
        {paymentStatus?.status === 'failed' && (
          <div className="flex flex-col space-y-4">
            <button 
              onClick={() => {
                setPaymentStatus(null);
                setError('');
              }}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
            >
              Try Again
            </button>
            <button 
              onClick={onBack}
              className="w-full text-gray-600 hover:text-gray-800 font-medium py-2 transition-colors"
            >
              Back to Course
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentForm;
