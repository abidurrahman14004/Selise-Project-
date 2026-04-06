import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Lock, CheckCircle, Shield } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './CheckoutPage.css';

export default function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // 0=form, 1=processing, 2=success
  const [form, setForm] = useState({
    cardName: '', cardNumber: '', expiry: '', cvv: '',
    billingAddress: '', city: '', zip: '', country: 'United States',
  });

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const formatCard = val => val.replace(/\D/g,'').slice(0,16).replace(/(.{4})/g,'$1 ').trim();
  const formatExpiry = val => { const v = val.replace(/\D/g,'').slice(0,4); return v.length > 2 ? `${v.slice(0,2)}/${v.slice(2)}` : v; };

  const handlePay = async (e) => {
    e.preventDefault();
    setStep(1);
    await new Promise(r => setTimeout(r, 2000));
    // Simulate enrollment
    const newEnrolled = [...(user.enrolledCourses || []), ...cart.map(c => c.id)];
    updateUser({ enrolledCourses: [...new Set(newEnrolled)] });
    clearCart();
    setStep(2);
  };

  if (step === 2) return (
    <div className="page-content checkout-success">
      <div className="checkout-success-card">
        <div className="checkout-success-icon"><CheckCircle size={56} /></div>
        <h1>Payment Successful! 🎉</h1>
        <p>You're now enrolled in {cart.length || 'your'} course{cart.length !== 1 ? 's' : ''}. Start learning right away!</p>
        <div className="checkout-success-actions">
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/dashboard')}>Go to My Learning</button>
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/courses')}>Browse More</button>
        </div>
      </div>
    </div>
  );

  if (cart.length === 0) { navigate('/courses'); return null; }

  return (
    <div className="page-content">
      <div className="container checkout-layout">
        {/* Form */}
        <div className="checkout-main">
          <h1>Checkout</h1>
          <div className="checkout-secure"><Lock size={14}/> Secured by 256-bit SSL encryption</div>

          {step === 1 ? (
            <div className="checkout-processing">
              <span className="spinner" style={{width:48,height:48,borderWidth:4}}/>
              <h3>Processing Payment…</h3>
              <p>Please wait, do not close this page.</p>
            </div>
          ) : (
            <form onSubmit={handlePay} className="checkout-form">
              <div className="checkout-section">
                <h3><CreditCard size={18}/> Payment Details</h3>
                <div className="form-group">
                  <label className="form-label">Name on Card</label>
                  <input name="cardName" className="form-control" placeholder="Alex Johnson" value={form.cardName} onChange={handleChange} required/>
                </div>
                <div className="form-group">
                  <label className="form-label">Card Number</label>
                  <div style={{position:'relative'}}>
                    <input
                      name="cardNumber" className="form-control" placeholder="1234 5678 9012 3456"
                      value={form.cardNumber}
                      onChange={e => setForm(p=>({...p,cardNumber:formatCard(e.target.value)}))}
                      required maxLength={19}
                    />
                    <span style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',fontSize:'1.2rem'}}>💳</span>
                  </div>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-4)'}}>
                  <div className="form-group">
                    <label className="form-label">Expiry Date</label>
                    <input name="expiry" className="form-control" placeholder="MM/YY" value={form.expiry} onChange={e=>setForm(p=>({...p,expiry:formatExpiry(e.target.value)}))} required maxLength={5}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">CVV</label>
                    <input name="cvv" className="form-control" placeholder="•••" type="password" maxLength={4} value={form.cvv} onChange={handleChange} required/>
                  </div>
                </div>
              </div>

              <div className="checkout-section">
                <h3>Billing Address</h3>
                <div className="form-group">
                  <label className="form-label">Street Address</label>
                  <input name="billingAddress" className="form-control" placeholder="123 Main St" value={form.billingAddress} onChange={handleChange}/>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'var(--space-4)'}}>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input name="city" className="form-control" placeholder="New York" value={form.city} onChange={handleChange}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">ZIP</label>
                    <input name="zip" className="form-control" placeholder="10001" value={form.zip} onChange={handleChange}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Country</label>
                    <select name="country" className="form-control" value={form.country} onChange={handleChange}>
                      {['United States','United Kingdom','Canada','Australia','Germany','France','India','Bangladesh'].map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="checkout-trust">
                <div className="checkout-trust-item"><Shield size={16} color="var(--clr-success)"/> SSL Secured</div>
                <div className="checkout-trust-item">💳 Visa / Mastercard / Amex</div>
                <div className="checkout-trust-item">↩️ 30-Day Refund</div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg checkout-pay-btn">
                <Lock size={16}/> Pay ${total.toFixed(2)} Now
              </button>
            </form>
          )}
        </div>

        {/* Order Summary */}
        <aside className="checkout-summary">
          <div className="checkout-summary-card">
            <h3>Order Summary</h3>
            <div className="checkout-courses">
              {cart.map(c => (
                <div key={c.id} className="checkout-course-row">
                  <img src={c.thumbnail} alt={c.title} className="checkout-course-thumb"/>
                  <div className="checkout-course-info">
                    <p className="checkout-course-title">{c.title}</p>
                    <p className="checkout-course-inst">{c.instructor}</p>
                  </div>
                  <span className="checkout-course-price">${c.price}</span>
                </div>
              ))}
            </div>
            <hr className="divider"/>
            <div className="checkout-total-row">
              <span>Total</span>
              <span className="checkout-total-amount">${total.toFixed(2)}</span>
            </div>
            <p className="checkout-guarantee">🔒 30-Day Money-Back Guarantee</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
