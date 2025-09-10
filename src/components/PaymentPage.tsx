import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { CreditCard, Shield, Lock } from 'lucide-react';
import PaymentForm from './PaymentForm';

// Replace with your actual Stripe publishable key
const stripePromise = loadStripe('pk_test_51QlcVoI7JSaXZxfqKpYk58nl59anQulA3mbjH4qFwXCEAPE41n3xxGgaBZc65CBJsevRXHCe9jCXPzjJmwgiIxGW00GzBTf0ex');

interface CourseData {
  id: number;
  name: string;
  price: number;
  currency: string;
  description?: string;
}

interface PaymentPageProps {
  course?: CourseData;
  studentId?: number;
}

const PaymentPage: React.FC<PaymentPageProps> = ({ 
  course = {
    id: 20,
    name: 'React Development',
    price: 99.99,
    currency: 'USD',
    description: 'Master React with advanced patterns and best practices'
  },
  studentId = 1
}) => {
  const [clientSecret, setClientSecret] = useState<string>('');
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);
  const [error, setError] = useState<string>('');

  const createPaymentIntent = async () => {
    setIsCreatingPayment(true);
    setError('');
    
    try {
      const response = await fetch('http://localhost:8080/api/payments/intents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(course.price), // Convert to cents
          currency: course.currency,
          courseId: course.id,
          userId: studentId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Payment creation failed: ${response.statusText}`);
      }

      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize payment');
      console.error('Payment creation error:', err);
    } finally {
      setIsCreatingPayment(false);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(price);
  };

  const resetPayment = () => {
    setClientSecret('');
    setError('');
  };

  if (clientSecret) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <Elements 
            stripe={stripePromise} 
            options={{
              clientSecret,
              appearance: {
                theme: 'stripe',
                variables: {
                  colorPrimary: '#3B82F6',
                  colorBackground: '#ffffff',
                  colorText: '#1F2937',
                  colorDanger: '#EF4444',
                  fontFamily: '"Inter", system-ui, sans-serif',
                  spacingUnit: '4px',
                  borderRadius: '8px',
                }
              }
            }}
          >
            <PaymentForm 
              course={course} 
              onBack={resetPayment}
              clientSecret={clientSecret}
            />
          </Elements>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
            <div className="flex items-center justify-center mb-3">
              <div className="bg-white/20 rounded-full p-3">
                <CreditCard className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white text-center">
              Secure Checkout
            </h1>
            <p className="text-blue-100 text-center mt-2">
              Complete your enrollment
            </p>
          </div>

          {/* Course Details */}
          <div className="px-8 py-6">
            <div className="text-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {course.name}
              </h2>
              {course.description && (
                <p className="text-gray-600 text-sm leading-relaxed">
                  {course.description}
                </p>
              )}
            </div>

            {/* Price Display */}
            <div className="bg-gray-50 rounded-xl p-6 mb-6 text-center">
              <div className="text-3xl font-bold text-gray-900 mb-1">
                {formatPrice(course.price, course.currency)}
              </div>
              <div className="text-sm text-gray-500">
                One-time payment • Lifetime access
              </div>
            </div>

            {/* Security Features */}
            <div className="mb-6">
              <div className="flex items-center justify-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-green-500" />
                  <span>SSL Secured</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-green-500" />
                  <span>256-bit Encryption</span>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {/* Pay Now Button */}
            <button
              onClick={createPaymentIntent}
              disabled={isCreatingPayment}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] disabled:scale-100 disabled:cursor-not-allowed shadow-lg"
            >
              {isCreatingPayment ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Initializing Payment...</span>
                </div>
              ) : (
                <span>Pay Now - {formatPrice(course.price, course.currency)}</span>
              )}
            </button>

            <p className="text-xs text-gray-500 text-center mt-4">
              By clicking "Pay Now", you agree to our Terms of Service and Privacy Policy. 
              Your payment is processed securely through Stripe.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
