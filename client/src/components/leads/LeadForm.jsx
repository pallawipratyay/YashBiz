// ============================================================
//  YashBiz Marketing - LeadForm
//  Production-ready create/edit form for a lead.
//  - Comprehensive validation with real-time feedback
//  - Accessibility features with ARIA attributes
//  - Loading states and error handling
// ============================================================
import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import api from '../../lib/api';

const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const SOURCES = ['web', 'referral', 'social', 'email', 'call', 'other'];

const NAME_CHARACTERS = /[^a-zA-Z ]/g;
// Strict lead email: rejects trailing characters after the valid domain
// (e.g. "user@gmail.com2521") by requiring an alphabetic 2-6 char TLD.
const EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z]{2,6})+$/;

// Validation utilities
const validateName = (value) => {
  const name = value.trim();
  if (!name) return 'Name is required.';
  if (!/^[a-zA-Z ]+$/.test(name)) return 'Name should contain only letters and spaces.';
  if (name.length < 2) return 'Name must be at least 2 characters.';
  if (name.length > 50) return 'Name cannot exceed 50 characters.';
  return '';
};

const validateEmail = (value) => {
  const email = value.trim();
  if (!email) return 'Email is required.';
  if (!EMAIL_REGEX.test(email)) return 'Enter a valid email address.';
  return '';
};

const validatePhone = (value) => {
  const phone = value.trim();
  if (!phone) return 'Phone is required.';
  if (!/^\d{10}$/.test(phone)) return 'Phone number must be exactly 10 digits.';
  return '';
};

const validateSource = (value) => {
  if (!value) return 'Source is required.';
  if (!SOURCES.includes(value)) return 'Invalid source value.';
  return '';
};

const validateStatus = (value) => {
  if (!value) return 'Status is required.';
  if (!STATUSES.includes(value)) return 'Invalid status value.';
  return '';
};

const validateAssignedTo = (value) => {
  if (!value) return 'Please assign an employee.';
  return '';
};

export default function LeadForm({ open, onClose, onSave, lead, saving }) {
  const [values, setValues] = useState(() => ({
    name: lead?.name || '',
    email: lead?.email || '',
    phone: lead?.phone || '',
    source: lead?.source || '',
    status: lead?.status || '',
    assignedTo: lead?.assignedTo?._id || lead?.assignedTo || '',
  }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeesError, setEmployeesError] = useState('');

  // Fetch active employees each time the modal opens so the dropdown is always
  // up to date (e.g. after a new employee is created).
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const loadEmployees = async () => {
      setEmployeesLoading(true);
      setEmployeesError('');
      try {
        const { data } = await api.get('/leads/assignable-employees');
        if (!cancelled) setEmployees(data?.data?.employees || []);
      } catch (requestError) {
        if (!cancelled) {
          setEmployees([]);
          setEmployeesError('Failed to load employees');
        }
      } finally {
        if (!cancelled) setEmployeesLoading(false);
      }
    };
    loadEmployees();
    return () => { cancelled = true; };
  }, [open]);

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;

    // Keep invalid characters out of the form even when users paste text.
    if (name === 'name') value = value.replace(NAME_CHARACTERS, '');
    if (name === 'phone') value = value.replace(/\D/g, '').slice(0, 10);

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
      case 'source':
        error = validateSource(value);
        break;
      case 'status':
        error = validateStatus(value);
        break;
      case 'assignedTo':
        error = validateAssignedTo(value);
        break;
      default:
        break;
    }
    setErrors((prev) => ({ ...prev, [name]: error || undefined }));
    return error;
  };

  const validate = () => {
    const next = {
      name: validateName(values.name),
      email: validateEmail(values.email),
      phone: validatePhone(values.phone),
      source: validateSource(values.source),
      status: validateStatus(values.status),
      assignedTo: validateAssignedTo(values.assignedTo),
    };

    setErrors(next);
    setTouched({ name: true, email: true, phone: true, source: true, status: true, assignedTo: true });

    return Object.values(next).every((error) => !error);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSave({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        source: values.source,
        status: values.status,
        assignedTo: values.assignedTo,
      });
    }
  };

  const getFieldError = (fieldName) => (touched[fieldName] || errors[fieldName]) ? errors[fieldName] : '';
  const isFormValid = [
    validateName(values.name),
    validateEmail(values.email),
    validatePhone(values.phone),
    validateSource(values.source),
    validateStatus(values.status),
    validateAssignedTo(values.assignedTo),
  ].every((error) => !error);

  const fieldClass = (name) => `field ${getFieldError(name) ? '!border-rose-500 !ring-rose-200' : ''}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={lead ? 'Edit lead' : 'Add lead'}
      subtitle={lead ? `Update ${lead.name}` : 'Create a new sales lead'}
      footer={
        <>
          <button
            type="button"
            className="button-secondary"
            onClick={onClose}
            disabled={saving}
            aria-label="Cancel lead form"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="lead-form"
            className="button relative"
            disabled={saving || !isFormValid}
            aria-label={lead ? 'Save lead changes' : 'Create new lead'}
          >
            {saving ? (
              <>
                <span className="inline-block animate-spin mr-2">⟳</span>
                {lead ? 'Saving…' : 'Creating…'}
              </>
            ) : (
              lead ? 'Save Changes' : 'Create Lead'
            )}
          </button>
        </>
      }
    >
      <form id="lead-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label htmlFor="lead-name" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Name *
          </label>
          <input
            id="lead-name"
            name="name"
            type="text"
            value={values.name}
            onChange={handleChange}
            onBlur={handleBlur}
            className={fieldClass('name')}
            placeholder="Lead name"
            maxLength={50}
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
          <label htmlFor="lead-email" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Email *
          </label>
          <input
            id="lead-email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            className={fieldClass('email')}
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
            <label htmlFor="lead-phone" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Phone *
            </label>
            <input
              id="lead-phone"
              name="phone"
              type="tel"
              value={values.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              className={fieldClass('phone')}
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
            <label htmlFor="lead-source" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Source *
            </label>
            <select
              id="lead-source"
              name="source"
              value={values.source}
              onChange={handleChange}
              onBlur={handleBlur}
              className={fieldClass('source')}
              aria-invalid={!!getFieldError('source')}
              aria-describedby={getFieldError('source') ? 'source-error' : undefined}
              disabled={saving}
            >
              <option value="">Select source</option>
              {SOURCES.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            {getFieldError('source') && (
              <p id="source-error" className="mt-1.5 text-xs text-rose-600" role="alert">
                {getFieldError('source')}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-status" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Status *
            </label>
            <select
              id="lead-status"
              name="status"
              value={values.status}
              onChange={handleChange}
              onBlur={handleBlur}
              className={fieldClass('status')}
              aria-invalid={!!getFieldError('status')}
              aria-describedby={getFieldError('status') ? 'status-error' : undefined}
              disabled={saving}
            >
              <option value="">Select status</option>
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
          <div>
            <label htmlFor="lead-assignedTo" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Assign to employee *
            </label>
            <select
              id="lead-assignedTo"
              name="assignedTo"
              value={values.assignedTo}
              onChange={handleChange}
              onBlur={handleBlur}
              className={fieldClass('assignedTo')}
              aria-invalid={!!getFieldError('assignedTo')}
              aria-describedby={getFieldError('assignedTo') ? 'assignedTo-error' : undefined}
              disabled={saving || employeesLoading}
            >
              {employeesLoading ? (
                <option value="">Loading employees...</option>
              ) : employeesError ? (
                <option value="">Failed to load employees</option>
              ) : employees.length === 0 ? (
                <option value="">No employees available</option>
              ) : (
                <>
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name}
                      {employee.position ? ` — ${employee.position}` : ''}
                    </option>
                  ))}
                </>
              )}
            </select>
            {!employeesLoading && employeesError && (
              <p className="mt-1.5 text-xs text-amber-600" role="alert">
                {employeesError} — please refresh the page or try again.
              </p>
            )}
            {!employeesLoading && !employeesError && employees.length === 0 && (
              <p className="mt-1.5 text-xs text-slate-500" role="alert">
                No employees available. Create an active employee first.
              </p>
            )}
            {getFieldError('assignedTo') && (
              <p id="assignedTo-error" className="mt-1.5 text-xs text-rose-600" role="alert">
                {getFieldError('assignedTo')}
              </p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

