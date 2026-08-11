// ============================================================
//  YashBiz Marketing - CustomerForm
//  Production-ready create/edit form for a customer.
//  - Comprehensive validation with real-time feedback
//  - Accessibility features with ARIA attributes
//  - Responsive design for all screen sizes
//  - Loading states and error handling
// ============================================================
import { useState } from 'react';
import Modal from '../ui/Modal';

const STATUSES = ['active', 'inactive', 'prospect'];

const initialState = { name: '', email: '', phone: '', company: '', status: 'active' };
const NAME_CHARACTERS = /[^a-zA-Z\s]/g;
const COMPANY_CHARACTERS = /[^a-zA-Z\s&.,\-]/g;
const EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

// Validation utilities
const validateName = (value) => {
  if (!value.trim()) return 'Name is required.';
  if (!/^[a-zA-Z\s]+$/.test(value)) return 'Name should contain only letters and spaces.';
  if (value.length < 2) return 'Name must be at least 2 characters';
  if (value.length > 100) return 'Name cannot exceed 100 characters';
  return '';
};

const validateEmail = (value) => {
  const email = value.trim();
  if (!email) return 'Email is required.';
  if (!EMAIL_REGEX.test(email)) return 'Enter a valid email address.';
  return '';
};

const validatePhone = (value) => {
  if (!value.trim()) return 'Phone is required.';
  const phoneRegex = /^\d{10}$/;
  if (!phoneRegex.test(value)) return 'Phone number must be exactly 10 digits.';
  return '';
};

const validateCompany = (value) => {
  if (!value.trim()) return 'Company is required.';
  if (!/^[a-zA-Z\s&.,-]+$/.test(value) || !/[a-zA-Z]/.test(value)) return 'Company should contain letters and only spaces, &, ., -, and commas.';
  if (value.length < 2) return 'Company name must be at least 2 characters';
  if (value.length > 150) return 'Company cannot exceed 150 characters';
  return '';
};

const validateStatus = (value) => {
  if (!value) return 'Status is required';
  if (!STATUSES.includes(value)) return 'Invalid status value';
  return '';
};

export default function CustomerForm({ open, onClose, onSave, customer, saving }) {
  const [values, setValues] = useState(() =>
    customer
      ? { name: customer.name || '', email: customer.email || '', phone: customer.phone || '', company: customer.company || '', status: customer.status || 'active' }
      : initialState
  );
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;

    // Keep invalid characters out of the form even when users paste text.
    if (name === 'name') value = value.replace(NAME_CHARACTERS, '');
    if (name === 'phone') value = value.replace(/\D/g, '').slice(0, 10);
    if (name === 'company') value = value.replace(COMPANY_CHARACTERS, '');

    setValues((prev) => ({ ...prev, [name]: value }));
    
    // Email feedback is immediate; other fields retain their blur-first UX.
    if (name === 'email') {
      setTouched((prev) => ({ ...prev, email: true }));
      validateField(name, value);
    } else if (touched[name]) {
      validateField(name, value);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, value);
  };

  const validateField = (name, value) => {
    let error = '';
    switch (name) {
      case 'name':
        error = validateName(value);
        break;
      case 'email':
        error = validateEmail(value);
        break;
      case 'phone':
        error = validatePhone(value);
        break;
      case 'company':
        error = validateCompany(value);
        break;
      case 'status':
        error = validateStatus(value);
        break;
      default:
        break;
    }
    setErrors((prev) => ({ ...prev, [name]: error || undefined }));
    return error;
  };

  const validate = () => {
    const next = {};
    next.name = validateName(values.name);
    next.email = validateEmail(values.email);
    next.phone = validatePhone(values.phone);
    next.company = validateCompany(values.company);
    next.status = validateStatus(values.status);
    
    setErrors(next);
    setTouched({ name: true, email: true, phone: true, company: true, status: true });
    
    return Object.values(next).every((error) => !error);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSave({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        company: values.company.trim(),
        status: values.status,
      });
    }
  };

  const getFieldError = (fieldName) => (touched[fieldName] || errors[fieldName]) ? errors[fieldName] : '';
  const isFormValid = [
    validateName(values.name),
    validateEmail(values.email),
    validatePhone(values.phone),
    validateCompany(values.company),
    validateStatus(values.status),
  ].every((error) => !error);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={customer ? 'Edit Customer' : 'Add Customer'}
      subtitle={customer ? `Update details for ${customer.name}` : 'Create a new customer record'}
      footer={
        <>
          <button 
            type="button" 
            className="button-secondary" 
            onClick={onClose} 
            disabled={saving}
            aria-label="Cancel customer form"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            form="customer-form" 
            className="button relative" 
            disabled={saving || !isFormValid}
            aria-label={customer ? 'Save customer changes' : 'Create new customer'}
          >
            {saving ? (
              <>
                <span className="inline-block animate-spin mr-2">⟳</span>
                {customer ? 'Saving…' : 'Creating…'}
              </>
            ) : (
              customer ? 'Save Changes' : 'Create Customer'
            )}
          </button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label 
            htmlFor="customer-name" 
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Name *
          </label>
          <input
            id="customer-name"
            name="name"
            type="text"
            value={values.name}
            onChange={handleChange}
            onBlur={handleBlur}
            className={`field ${getFieldError('name') ? '!border-rose-500 !ring-rose-200' : ''}`}
            placeholder="Customer name"
            maxLength={100}
            pattern="[A-Za-z ]+"
            aria-invalid={!!getFieldError('name')}
            aria-describedby={getFieldError('name') ? 'name-error' : undefined}
            disabled={saving}
          />
          {getFieldError('name') && (
            <p id="name-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {getFieldError('name')}
            </p>
          )}
        </div>

        <div>
          <label 
            htmlFor="customer-email" 
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Email *
          </label>
          <input
            id="customer-email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            className={`field ${getFieldError('email') ? '!border-rose-500 !ring-rose-200' : ''}`}
            placeholder="name@company.com"
            aria-invalid={!!getFieldError('email')}
            aria-describedby={getFieldError('email') ? 'email-error' : undefined}
            disabled={saving}
          />
          {getFieldError('email') && (
            <p id="email-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {getFieldError('email')}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label 
              htmlFor="customer-phone" 
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Phone *
            </label>
            <input
              id="customer-phone"
              name="phone"
            type="tel"
              value={values.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              className={`field ${getFieldError('phone') ? '!border-rose-500 !ring-rose-200' : ''}`}
            placeholder="9876543210"
            inputMode="numeric"
            maxLength={10}
            pattern="[0-9]{10}"
              aria-invalid={!!getFieldError('phone')}
              aria-describedby={getFieldError('phone') ? 'phone-error' : undefined}
              disabled={saving}
            />
            {getFieldError('phone') && (
              <p id="phone-error" className="mt-1.5 text-xs text-rose-600" role="alert">
                {getFieldError('phone')}
              </p>
            )}
          </div>
          <div>
            <label 
              htmlFor="customer-company" 
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Company *
            </label>
            <input
              id="customer-company"
              name="company"
            type="text"
              value={values.company}
              onChange={handleChange}
              onBlur={handleBlur}
              className={`field ${getFieldError('company') ? '!border-rose-500 !ring-rose-200' : ''}`}
            placeholder="Company name"
            maxLength={150}
            pattern="^[A-Za-z&., \-]+$"
              aria-invalid={!!getFieldError('company')}
              aria-describedby={getFieldError('company') ? 'company-error' : undefined}
              disabled={saving}
            />
            {getFieldError('company') && (
              <p id="company-error" className="mt-1.5 text-xs text-rose-600" role="alert">
                {getFieldError('company')}
              </p>
            )}
          </div>
        </div>

        <div>
          <label 
            htmlFor="customer-status" 
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            Status *
          </label>
          <select
            id="customer-status"
            name="status"
            value={values.status}
            onChange={handleChange}
            onBlur={handleBlur}
            className={`field ${getFieldError('status') ? '!border-rose-500 !ring-rose-200' : ''}`}
            aria-invalid={!!getFieldError('status')}
            aria-describedby={getFieldError('status') ? 'status-error' : undefined}
            disabled={saving}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          {getFieldError('status') && (
            <p id="status-error" className="mt-1.5 text-xs text-rose-600" role="alert">
              {getFieldError('status')}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
