import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';

const ROLES = ['admin', 'hr', 'sales_manager', 'sales_executive', 'marketing_manager', 'accountant', 'employee'];
const STATUSES = ['active', 'inactive', 'on_leave'];
const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];

const initialState = {
  profilePhoto: '',
  name: '',
  email: '',
  phone: '',
  gender: 'prefer_not_to_say',
  dateOfBirth: '',
  address: '',
  department: '',
  position: '',
  role: 'employee',
  salary: '',
  hireDate: '',
  status: 'active',
  emergencyContactName: '',
  emergencyContactPhone: '',
  emergencyContactRelation: '',
};

const emailRegex = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

const validateField = (name, value, values) => {
  switch (name) {
    case 'name':
      if (!value.trim()) return 'Full name is required.';
      if (!/^[a-zA-Z\s]+$/.test(value.trim())) return 'Name should contain only letters and spaces.';
      return '';
    case 'email':
      if (!value.trim()) return 'Email is required.';
      if (!emailRegex.test(value.trim())) return 'Enter a valid email address.';
      return '';
    case 'phone':
      if (!value.trim()) return 'Phone number is required.';
      if (!/^\d{10}$/.test(value.trim())) return 'Phone number must be exactly 10 digits.';
      return '';
    case 'department':
      if (!value.trim()) return 'Department is required.';
      return '';
    case 'position':
      if (!value.trim()) return 'Designation is required.';
      return '';
    case 'role':
      if (!value) return 'Role is required.';
      return '';
    case 'salary':
      if (value === '') return 'Salary is required.';
      if (Number(value) < 0 || Number.isNaN(Number(value))) return 'Salary must be a non-negative number.';
      return '';
    case 'hireDate':
      if (!value) return 'Joining date is required.';
      if (Number.isNaN(new Date(value).getTime())) return 'Joining date must be valid.';
      return '';
    case 'dateOfBirth':
      if (value && Number.isNaN(new Date(value).getTime())) return 'Date of birth must be valid.';
      return '';
    case 'emergencyContactPhone':
      if (value && !/^\d{10}$/.test(value.trim())) return 'Emergency contact phone must be exactly 10 digits.';
      return '';
    case 'profilePhoto':
      if (value && value.trim().length > 500) return 'Profile photo URL is too long.';
      return '';
    default:
      return '';
  }
};

const fieldClass = (hasError) => `field ${hasError ? 'field-error' : ''}`;

export default function EmployeeForm({ open, onClose, onSave, employee, saving }) {
  const [values, setValues] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setValues(employee ? {
      profilePhoto: employee.profilePhoto || '',
      name: employee.name || '',
      email: employee.email || '',
      phone: employee.phone || '',
      gender: employee.gender || 'prefer_not_to_say',
      dateOfBirth: employee.dateOfBirth ? String(employee.dateOfBirth).slice(0, 10) : '',
      address: employee.address || '',
      department: employee.department || '',
      position: employee.position || '',
      role: employee.role || 'employee',
      salary: employee.salary ?? '',
      hireDate: employee.hireDate ? String(employee.hireDate).slice(0, 10) : '',
      status: employee.status || (employee.isActive ? 'active' : 'inactive'),
      emergencyContactName: employee.emergencyContact?.name || '',
      emergencyContactPhone: employee.emergencyContact?.phone || '',
      emergencyContactRelation: employee.emergencyContact?.relation || '',
    } : initialState);
    setErrors({});
    setTouched({});
  }, [employee, open]);

  const validateAll = (nextValues) => {
    const nextErrors = {};
    ['name', 'email', 'phone', 'department', 'position', 'role', 'salary', 'hireDate', 'dateOfBirth', 'emergencyContactPhone', 'profilePhoto'].forEach((key) => {
      const message = validateField(key, nextValues[key], nextValues);
      if (message) nextErrors[key] = message;
    });
    return nextErrors;
  };

  const handleChange = (event) => {
    const { name } = event.target;
    let { value } = event.target;

    if (name === 'name') value = value.replace(/[^a-zA-Z\s]/g, '');
    if (name === 'phone' || name === 'emergencyContactPhone') value = value.replace(/\D/g, '').slice(0, 10);

    const nextValues = { ...values, [name]: value };
    setValues(nextValues);

    if (touched[name]) {
      setErrors(validateAll(nextValues));
    }
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    setTouched((previous) => ({ ...previous, [name]: true }));
    setErrors(validateAll(values));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = validateAll(values);
    setErrors(nextErrors);
    setTouched(Object.keys(initialState).reduce((accumulator, key) => ({ ...accumulator, [key]: true }), {}));
    if (Object.keys(nextErrors).length) return;

    onSave({
      profilePhoto: values.profilePhoto.trim(),
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      gender: values.gender,
      dateOfBirth: values.dateOfBirth || null,
      address: values.address.trim(),
      department: values.department.trim(),
      position: values.position.trim(),
      role: values.role,
      salary: Number(values.salary),
      hireDate: values.hireDate || null,
      status: values.status,
      isActive: values.status !== 'inactive',
      emergencyContact: {
        name: values.emergencyContactName.trim(),
        phone: values.emergencyContactPhone.trim(),
        relation: values.emergencyContactRelation.trim(),
      },
    });
  };

  const isValid = Object.keys(validateAll(values)).length === 0;
  const errorFor = (name) => touched[name] ? errors[name] : '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={employee ? 'Edit Employee' : 'Add Employee'}
      subtitle={employee ? `Update ${employee.name}` : 'Create a complete employee record'}
      footer={
        <>
          <button type="button" className="button-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="employee-form" className="button" disabled={saving || !isValid}>
            {saving ? 'Saving...' : employee ? 'Save Changes' : 'Create Employee'}
          </button>
        </>
      }
    >
      <form id="employee-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Profile Photo URL</label>
            <input name="profilePhoto" value={values.profilePhoto} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('profilePhoto'))} placeholder="https://example.com/photo.jpg" />
            {errorFor('profilePhoto') && <p className="mt-1 text-xs text-rose-600">{errorFor('profilePhoto')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Full Name *</label>
            <input name="name" value={values.name} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('name'))} placeholder="Employee full name" />
            {errorFor('name') && <p className="mt-1 text-xs text-rose-600">{errorFor('name')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Email *</label>
            <input name="email" type="email" value={values.email} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('email'))} placeholder="name@company.com" />
            {errorFor('email') && <p className="mt-1 text-xs text-rose-600">{errorFor('email')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Phone *</label>
            <input name="phone" value={values.phone} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('phone'))} placeholder="9876543210" />
            {errorFor('phone') && <p className="mt-1 text-xs text-rose-600">{errorFor('phone')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Gender</label>
            <select name="gender" value={values.gender} onChange={handleChange} className="field">
              {GENDERS.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Date of Birth</label>
            <input name="dateOfBirth" type="date" value={values.dateOfBirth} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('dateOfBirth'))} />
            {errorFor('dateOfBirth') && <p className="mt-1 text-xs text-rose-600">{errorFor('dateOfBirth')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Department *</label>
            <input name="department" value={values.department} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('department'))} placeholder="Sales" />
            {errorFor('department') && <p className="mt-1 text-xs text-rose-600">{errorFor('department')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Designation *</label>
            <input name="position" value={values.position} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('position'))} placeholder="Sales Executive" />
            {errorFor('position') && <p className="mt-1 text-xs text-rose-600">{errorFor('position')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Role *</label>
            <select name="role" value={values.role} onChange={handleChange} className="field">
              {ROLES.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Status *</label>
            <select name="status" value={values.status} onChange={handleChange} className="field">
              {STATUSES.map((item) => <option key={item} value={item}>{item.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Salary *</label>
            <input name="salary" type="number" min="0" value={values.salary} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('salary'))} placeholder="50000" />
            {errorFor('salary') && <p className="mt-1 text-xs text-rose-600">{errorFor('salary')}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Joining Date *</label>
            <input name="hireDate" type="date" value={values.hireDate} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('hireDate'))} />
            {errorFor('hireDate') && <p className="mt-1 text-xs text-rose-600">{errorFor('hireDate')}</p>}
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Address</label>
            <textarea name="address" value={values.address} onChange={handleChange} className="field min-h-24" placeholder="Street, city, state" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Emergency Contact Name</label>
            <input name="emergencyContactName" value={values.emergencyContactName} onChange={handleChange} className="field" placeholder="Primary contact" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">Emergency Contact Phone</label>
            <input name="emergencyContactPhone" value={values.emergencyContactPhone} onChange={handleChange} onBlur={handleBlur} className={fieldClass(!!errorFor('emergencyContactPhone'))} placeholder="9876543210" />
            {errorFor('emergencyContactPhone') && <p className="mt-1 text-xs text-rose-600">{errorFor('emergencyContactPhone')}</p>}
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm font-semibold text-slate-700">Emergency Contact Relation</label>
            <input name="emergencyContactRelation" value={values.emergencyContactRelation} onChange={handleChange} className="field" placeholder="Spouse, sibling, parent" />
          </div>
        </div>
      </form>
    </Modal>
  );
}
