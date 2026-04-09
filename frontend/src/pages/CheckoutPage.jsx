import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CreditCard, Lock, CheckCircle, Shield } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatBDT } from '../lib/currency';
import { applyCourseImageFallback, getCourseImageSource } from '../lib/courseArtwork';
import './CheckoutPage.css';

export default function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paymentStatus = searchParams.get('paymentStatus');

  const [submitting, setSubmitting] = useState(false);
  const [syncedSuccess, setSyncedSuccess] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    phone: '',
    billingAddress: '',
    city: '',
    state: '',
    zip: '',
    country: 'Bangladesh',
  });

  useEffect(() => {
    if (paymentStatus !== 'success' || syncedSuccess) return;

    const newEnrolled = [...(user?.enrolledCourses || []), ...cart.map(course => course.id)];
    updateUser({ enrolledCourses: [...new Set(newEnrolled)] });
    clearCart();
    setSyncedSuccess(true);
  }, [cart, clearCart, paymentStatus, syncedSuccess, updateUser, user]);

  const handleChange = event => setForm(prev => ({ ...prev, [event.target.name]: event.target.value }));

  const handlePay = async event => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/payments/sslcommerz/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('lms_token')}`,
        },
        body: JSON.stringify({
          courseIds: cart.map(course => course.id),
          phone: form.phone,
          billingAddress: form.billingAddress,
          city: form.city,
          state: form.state,
          zip: form.zip,
          country: form.country,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to start payment');
      }

      if (data.data?.bypassedPayment) {
        const newEnrolled = [...(user?.enrolledCourses || []), ...data.data.enrolledCourseIds];
        updateUser({ enrolledCourses: [...new Set(newEnrolled)] });
        clearCart();
        navigate('/dashboard');
        return;
      }

      if (!data.data?.gatewayUrl) {
        throw new Error('Payment gateway URL was not returned');
      }

      window.location.href = data.data.gatewayUrl;
    } catch (requestError) {
      setError(requestError.message);
      setSubmitting(false);
    }
  };

  if (paymentStatus === 'success') {
    return (
      <div className="page-content checkout-success">
        <div className="checkout-success-card">
          <div className="checkout-success-icon"><CheckCircle size={56} /></div>
          <h1>Payment Successful!</h1>
          <p>Your payment has been confirmed and your LMS enrollments are now active.</p>
          <div className="checkout-success-actions">
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/dashboard')}>Go to My Learning</button>
            <button className="btn btn-outline btn-lg" onClick={() => navigate('/courses')}>Browse More</button>
          </div>
        </div>
      </div>
    );
  }

  if (!cart.length) {
    navigate('/courses');
    return null;
  }

  return (
    <div className="page-content">
      <div className="container checkout-layout">
        <div className="checkout-main">
          <h1>Checkout</h1>
          <div className="checkout-secure"><Lock size={14} /> Hosted checkout via SSLCommerz</div>

          {paymentStatus === 'failed' && (
            <div className="checkout-processing" style={{ marginBottom: 'var(--space-5)' }}>
              <h3>Payment Failed</h3>
              <p>Your payment did not complete. You can review the details and try again.</p>
            </div>
          )}

          {paymentStatus === 'cancelled' && (
            <div className="checkout-processing" style={{ marginBottom: 'var(--space-5)' }}>
              <h3>Payment Cancelled</h3>
              <p>The payment was cancelled before completion. Your cart is still here.</p>
            </div>
          )}

          {submitting ? (
            <div className="checkout-processing">
              <span className="spinner" style={{ width: 48, height: 48, borderWidth: 4 }} />
              <h3>Preparing Secure Checkout…</h3>
              <p>You’ll be redirected to the hosted gateway in a moment.</p>
            </div>
          ) : (
            <form onSubmit={handlePay} className="checkout-form">
              {error && (
                <div className="checkout-processing" style={{ marginBottom: 'var(--space-5)', alignItems: 'flex-start' }}>
                  <h3>Checkout Error</h3>
                  <p>{error}</p>
                </div>
              )}

              <div className="checkout-section">
                <h3><CreditCard size={18} /> Customer Details</h3>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input name="phone" className="form-control" placeholder="01XXXXXXXXX" value={form.phone} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Street Address</label>
                  <input name="billingAddress" className="form-control" placeholder="House, road, area" value={form.billingAddress} onChange={handleChange} required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input name="city" className="form-control" placeholder="Dhaka" value={form.city} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State / District</label>
                    <input name="state" className="form-control" placeholder="Dhaka" value={form.state} onChange={handleChange} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label className="form-label">Postcode</label>
                    <input name="zip" className="form-control" placeholder="1207" value={form.zip} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Country</label>
                    <select name="country" className="form-control" value={form.country} onChange={handleChange}>
                      {['Bangladesh', 'India', 'United States', 'United Kingdom', 'Canada', 'Australia'].map(option => <option key={option}>{option}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="checkout-trust">
                <div className="checkout-trust-item"><Shield size={16} color="var(--clr-success)" /> Secure hosted payment page</div>
                <div className="checkout-trust-item">Docker-backed LMS enrollment</div>
                <div className="checkout-trust-item">Automatic enrollment after payment</div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg checkout-pay-btn">
                <Lock size={16} /> Pay {formatBDT(total)} with SSLCommerz
              </button>
            </form>
          )}
        </div>

        <aside className="checkout-summary">
          <div className="checkout-summary-card">
            <h3>Order Summary</h3>
            <div className="checkout-courses">
              {cart.map(course => (
                <div key={course.id} className="checkout-course-row">
                  <img
                    src={getCourseImageSource(course.thumbnail, { title: course.title, category: course.category })}
                    alt={course.title}
                    className="checkout-course-thumb"
                    onError={event => applyCourseImageFallback(event, { title: course.title, category: course.category })}
                  />
                  <div className="checkout-course-info">
                    <p className="checkout-course-title">{course.title}</p>
                    <p className="checkout-course-inst">{course.instructor}</p>
                  </div>
                  <span className="checkout-course-price">{formatBDT(course.price)}</span>
                </div>
              ))}
            </div>
            <hr className="divider" />
            <div className="checkout-total-row">
              <span>Total</span>
              <span className="checkout-total-amount">{formatBDT(total)}</span>
            </div>
            <p className="checkout-guarantee">Secure hosted payment with automatic course enrollment</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
