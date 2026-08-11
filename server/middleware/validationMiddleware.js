// ============================================================
//  YashBiz Marketing - Validation Middleware
//  Provides reusable request-body validators for the modules.
//  Validators run before the controller and return a 400 error
//  if validation fails, otherwise they proceed to the next
//  middleware/handler.
// ============================================================

const { createError } = require('../utils/errorHelper');
const mongoose = require('mongoose');

// Valid customer statuses (must match the Customer model)
const CUSTOMER_STATUSES = ['active', 'inactive', 'prospect'];

// Basic email regex used by the Customer model
// A strict, practical email pattern: it supports standard local-part
// characters (including +) while requiring valid dot-separated domain labels.
const EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const CUSTOMER_NAME_REGEX = /^[a-zA-Z\s]+$/;
const CUSTOMER_PHONE_REGEX = /^\d{10}$/;
const CUSTOMER_COMPANY_REGEX = /^[a-zA-Z\s&.,-]+$/;
const LEAD_SOURCES = ['web', 'referral', 'social', 'email', 'call', 'other'];
const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const { ROLES } = require('../utils/roles');
const EMPLOYEE_ROLES = ROLES;
const EMPLOYEE_STATUSES = ['active', 'inactive', 'on_leave'];
const EMPLOYEE_GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];
const ATTENDANCE_STATUSES = ['present', 'absent', 'leave', 'remote'];
const SALARY_PAYMENT_STATUSES = ['pending', 'paid', 'cancelled'];
const CAMPAIGN_STATUSES = ['draft', 'active', 'paused', 'completed'];
const CAMPAIGN_CHANNELS = ['email', 'sms', 'whatsapp', 'social', 'phone', 'website'];

// ------------------------------------------------------------
// Helper: validate a customer payload
// bodyIsRequired: true when creating (fields are required),
//                 false when updating (only validate provided fields)
// ------------------------------------------------------------
const validateCustomerPayload = (body, bodyIsRequired) => {
  const errors = [];

  // Name
  if (bodyIsRequired && (typeof body.name !== 'string' || !body.name.trim())) {
    errors.push('Name is required.');
  } else if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
    errors.push('Name is required.');
  } else if (typeof body.name === 'string' && !CUSTOMER_NAME_REGEX.test(body.name.trim())) {
    errors.push('Name should contain only letters and spaces.');
  } else if (typeof body.name === 'string' && body.name.trim().length > 150) {
    errors.push('Customer name cannot be more than 150 characters');
  }

  // Email
  if (bodyIsRequired && (typeof body.email !== 'string' || !body.email.trim())) {
    errors.push('Email is required.');
  } else if (body.email !== undefined && (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim()))) {
    errors.push('Enter a valid email address.');
  }

  // Phone
  if (bodyIsRequired && (typeof body.phone !== 'string' || !body.phone.trim())) {
    errors.push('Phone is required.');
  } else if (body.phone !== undefined && (typeof body.phone !== 'string' || !CUSTOMER_PHONE_REGEX.test(body.phone))) {
    errors.push('Phone number must be exactly 10 digits.');
  }

  // Company
  if (bodyIsRequired && (typeof body.company !== 'string' || !body.company.trim())) {
    errors.push('Company is required.');
  } else if (body.company !== undefined && (typeof body.company !== 'string' || !body.company.trim() || !CUSTOMER_COMPANY_REGEX.test(body.company.trim()) || !/[a-zA-Z]/.test(body.company))) {
    errors.push('Company should contain letters and only spaces, &, ., -, and commas.');
  } else if (typeof body.company === 'string' && body.company.trim().length > 150) {
    errors.push('Company name cannot be more than 150 characters');
  }

  // Status
  if (body.status !== undefined && !CUSTOMER_STATUSES.includes(body.status)) {
    errors.push(
      `Status must be one of: ${CUSTOMER_STATUSES.join(', ')}`
    );
  }

  return errors;
};

// ------------------------------------------------------------
// Middleware: validateCustomer (used for create + update)
// Detects whether this is a create (POST) or update (PUT) request
// based on the HTTP method.
// ------------------------------------------------------------
const validateCustomer = (req, res, next) => {
  const bodyIsRequired = req.method === 'POST';
  const errors = validateCustomerPayload(req.body, bodyIsRequired);

  if (errors.length > 0) {
    return next(createError(400, errors.join(', ')));
  }

  next();
};

// ------------------------------------------------------------
// Middleware: validateCustomerQuery
// Validates listing query parameters before they are used for
// pagination, filtering, and sorting.
// ------------------------------------------------------------
const validateCustomerQuery = (req, res, next) => {
  const { page, limit, status, sort, search } = req.query;
  const errors = [];
  const isPositiveInteger = (value) => /^\d+$/.test(String(value)) && Number(value) > 0;

  if (page !== undefined && !isPositiveInteger(page)) {
    errors.push('Page must be a positive integer');
  }

  if (limit !== undefined && !isPositiveInteger(limit)) {
    errors.push('Limit must be a positive integer');
  }

  if (status !== undefined && !CUSTOMER_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${CUSTOMER_STATUSES.join(', ')}`);
  }

  if (sort !== undefined && !['asc', 'desc'].includes(sort)) {
    errors.push('Sort must be either asc or desc');
  }

  if (search !== undefined && (typeof search !== 'string' || search.trim().length > 150)) {
    errors.push('Search must be a string no longer than 150 characters');
  }

  if (errors.length > 0) {
    return next(createError(400, errors.join(', ')));
  }

  next();
};

// Campaign name: letters, numbers, spaces, hyphens (-), and underscores (_).
const CAMPAIGN_NAME_REGEX = /^[A-Za-z0-9 _-]{3,100}$/;

const validateCampaignPayload = (body, bodyIsRequired) => {
  const errors = {};
  const isProvided = (v) => v !== undefined && v !== null && v !== '';
  const isValidNumber = (v) => typeof v === 'number' && !Number.isNaN(v) || (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)));

  // ---- Name ----
  const name = body.name;
  const nameProvided = isProvided(name);
  if (bodyIsRequired && !nameProvided) {
    errors.name = 'Enter a valid campaign name.';
  } else if (nameProvided) {
    const trimmed = String(name).trim();
    if (trimmed.length < 3 || trimmed.length > 100) {
      errors.name = 'Enter a valid campaign name.';
    } else if (!CAMPAIGN_NAME_REGEX.test(trimmed)) {
      errors.name = 'Enter a valid campaign name.';
    }
  }

// ---- Description ----
  const description = body.description;
  const descriptionProvided = isProvided(description);
  if (bodyIsRequired && !descriptionProvided) {
    errors.description = 'Description is required.';
  } else if (descriptionProvided) {
    const trimmed = String(description).trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      errors.description = 'Description must be between 10 and 500 characters.';
    }
  }

  // ---- Channel ----
  const channel = body.channel;
  if (bodyIsRequired && !isProvided(channel)) {
    errors.channel = 'Channel is required.';
  } else if (channel !== undefined && !CAMPAIGN_CHANNELS.includes(channel)) {
    errors.channel = `Channel must be one of: ${CAMPAIGN_CHANNELS.join(', ')}`;
  }

  // ---- Status ----
  const status = body.status;
  if (bodyIsRequired && !isProvided(status)) {
    errors.status = 'Status is required.';
  } else if (status !== undefined && !CAMPAIGN_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${CAMPAIGN_STATUSES.join(', ')}`;
  }

  // ---- Budget ----
  const budget = body.budget;
  if (bodyIsRequired && !isProvided(budget)) {
    errors.budget = 'Budget is required.';
  } else if (isProvided(budget)) {
    const budgetValue = Number(budget);
    if (!isValidNumber(budget) || Number.isNaN(budgetValue) || budgetValue <= 0 || budgetValue > 100000000) {
      errors.budget = 'Budget must be a numeric value greater than 0 and up to 100000000.';
    }
  }

  // ---- Spent (cannot exceed Budget) ----
  const spent = body.spent;
  if (isProvided(spent)) {
    const spentValue = Number(spent);
    if (!isValidNumber(spent) || Number.isNaN(spentValue) || spentValue < 0) {
      errors.spent = 'Spent cannot be negative.';
    } else if (isProvided(budget) && Number.isFinite(Number(budget)) && spentValue > Number(budget)) {
      errors.spent = 'Spent cannot exceed Budget.';
    }
  }

  // ---- Performance (0-100) ----
  const performance = body.performance;
  if (isProvided(performance)) {
    const perfValue = Number(performance);
    if (!isValidNumber(performance) || Number.isNaN(perfValue) || perfValue < 0 || perfValue > 100) {
      errors.performance = 'Performance must be a number between 0 and 100.';
    }
  }

  // ---- Conversion (0-100) ----
  const conversionRate = body.conversionRate;
  if (isProvided(conversionRate)) {
    const convValue = Number(conversionRate);
    if (!isValidNumber(conversionRate) || Number.isNaN(convValue) || convValue < 0 || convValue > 100) {
      errors.conversionRate = 'Conversion rate must be a number between 0 and 100.';
    }
  }

  // ---- Reach (integer >= 0) ----
  const reach = body.reach;
  if (isProvided(reach)) {
    const reachValue = Number(reach);
    if (!isValidNumber(reach) || Number.isNaN(reachValue) || !Number.isInteger(reachValue) || reachValue < 0) {
      errors.reach = 'Reach must be a non-negative integer.';
    }
  }

  // ---- Leads Generated (integer >= 0, <= Reach) ----
  const leadsGenerated = body.leadsGenerated;
  if (isProvided(leadsGenerated)) {
    const leadsValue = Number(leadsGenerated);
    if (!isValidNumber(leadsGenerated) || Number.isNaN(leadsValue) || !Number.isInteger(leadsValue) || leadsValue < 0) {
      errors.leadsGenerated = 'Leads generated must be a non-negative integer.';
    } else if (isProvided(reach) && Number.isFinite(Number(reach)) && leadsValue > Number(reach)) {
      errors.leadsGenerated = 'Leads generated cannot exceed Reach.';
    }
  }

  // ---- Dates ----
  const startDate = body.startDate;
  const endDate = body.endDate;
  const assignedEmployee = body.assignedEmployee;
  const startProvided = isProvided(startDate);
  const endProvided = isProvided(endDate);
  if (bodyIsRequired && !startProvided) {
    errors.startDate = 'Start date is required.';
  } else if (startProvided && Number.isNaN(new Date(startDate).getTime())) {
    errors.startDate = 'Start date must be a valid date.';
  }
  if (bodyIsRequired && !endProvided) {
    errors.endDate = 'End date is required.';
  } else if (endProvided && Number.isNaN(new Date(endDate).getTime())) {
    errors.endDate = 'End date must be a valid date.';
  }
  if (startProvided && endProvided && !Number.isNaN(new Date(startDate).getTime()) && !Number.isNaN(new Date(endDate).getTime())) {
    if (new Date(startDate) > new Date(endDate)) {
      errors.startDate = 'Start date cannot be after End date.';
      errors.endDate = 'End date cannot be before Start date.';
    }
  }

  if (assignedEmployee !== undefined && assignedEmployee !== null && assignedEmployee !== '' && !mongoose.isValidObjectId(assignedEmployee)) {
    errors.assignedEmployee = 'Assigned employee must be a valid employee ID.';
  }

  return errors;
};

const validateCampaign = (req, res, next) => {
  // Enforce required fields on both create (POST) and update (PUT) so the
  // server applies the same validation rules as the client form.
  const errors = validateCampaignPayload(req.body, true);
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'Campaign validation failed', errors));
  next();
};

const validateCampaignQuery = (req, res, next) => {
  const { page, limit, status, channel, search, assignedEmployee } = req.query;
  const errors = [];
  const isPositiveInteger = (value) => /^\d+$/.test(String(value)) && Number(value) > 0;

  if (page !== undefined && !isPositiveInteger(page)) errors.push('Page must be a positive integer');
  if (limit !== undefined && !isPositiveInteger(limit)) errors.push('Limit must be a positive integer');
  if (status !== undefined && !CAMPAIGN_STATUSES.includes(status)) errors.push(`Status must be one of: ${CAMPAIGN_STATUSES.join(', ')}`);
  if (channel !== undefined && !CAMPAIGN_CHANNELS.includes(channel)) errors.push(`Channel must be one of: ${CAMPAIGN_CHANNELS.join(', ')}`);
  if (search !== undefined && (typeof search !== 'string' || search.trim().length > 200)) errors.push('Search must be a string no longer than 200 characters');
  if (assignedEmployee !== undefined && !mongoose.isValidObjectId(assignedEmployee)) errors.push('Assigned employee must be a valid employee ID');

  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const LEAD_NAME_REGEX = /^[a-zA-Z ]+$/;
const LEAD_PHONE_REGEX = /^\d{10}$/;
// Strict lead email: requires an alphabetic 2-6 char TLD, so trailing garbage
// after a valid domain (e.g. "user@gmail.com2521") is rejected.
const LEAD_EMAIL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z]{2,6})+$/;

const validateLead = (req, res, next) => {
  const isCreate = req.method === 'POST';
  const { name, email, phone, source, status, assignedTo } = req.body;
  const errors = [];

  // Name: required, letters + spaces only, min 2, max 50
  if (isCreate && (typeof name !== 'string' || !name.trim())) {
    errors.push('Name is required.');
  } else if (name !== undefined && typeof name !== 'string') {
    errors.push('Name should contain only letters and spaces.');
  } else if (name !== undefined && !LEAD_NAME_REGEX.test(name.trim())) {
    errors.push('Name should contain only letters and spaces.');
  } else if (name !== undefined && (name.trim().length < 2 || name.trim().length > 50)) {
    errors.push('Name must be between 2 and 50 characters.');
  }

  // Email: required, strict valid email
  if (isCreate && (typeof email !== 'string' || !email.trim())) {
    errors.push('Email is required.');
  } else if (email !== undefined && (typeof email !== 'string' || !LEAD_EMAIL_REGEX.test(email.trim()))) {
    errors.push('Enter a valid email address.');
  }

  // Phone: required, exactly 10 digits
  if (isCreate && (typeof phone !== 'string' || !phone.trim())) {
    errors.push('Phone is required.');
  } else if (phone !== undefined && (typeof phone !== 'string' || !LEAD_PHONE_REGEX.test(phone.trim()))) {
    errors.push('Phone number must be exactly 10 digits.');
  }

  // Source: required on create, valid enum otherwise
  if (isCreate && !LEAD_SOURCES.includes(source)) {
    errors.push('Source is required.');
  } else if (source !== undefined && !LEAD_SOURCES.includes(source)) {
    errors.push(`Source must be one of: ${LEAD_SOURCES.join(', ')}`);
  }

  // Status: required on create, valid enum otherwise
  if (isCreate && !LEAD_STATUSES.includes(status)) {
    errors.push('Status is required.');
  } else if (status !== undefined && !LEAD_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${LEAD_STATUSES.join(', ')}`);
  }

  // Assigned employee: required on create, valid ObjectId otherwise
  if (isCreate && (assignedTo === undefined || assignedTo === null || assignedTo === '')) {
    errors.push('Please assign an employee.');
  } else if (assignedTo !== undefined && assignedTo !== null && assignedTo !== '' && !mongoose.isValidObjectId(assignedTo)) {
    errors.push('Invalid employee ID');
  }

  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateLeadQuery = (req, res, next) => {
  const { page, limit, status, assignedTo, sort, search } = req.query;
  const errors = [];
  const isPositiveInteger = (value) => /^\d+$/.test(String(value)) && Number(value) > 0;
  if (page !== undefined && !isPositiveInteger(page)) errors.push('Page must be a positive integer');
  if (limit !== undefined && !isPositiveInteger(limit)) errors.push('Limit must be a positive integer');
  if (status !== undefined && !LEAD_STATUSES.includes(status)) errors.push(`Status must be one of: ${LEAD_STATUSES.join(', ')}`);
  if (assignedTo !== undefined && !mongoose.isValidObjectId(assignedTo)) errors.push('Invalid employee ID');
  if (sort !== undefined && !['asc', 'desc'].includes(sort)) errors.push('Sort must be either asc or desc');
  if (search !== undefined && (typeof search !== 'string' || search.trim().length > 150)) errors.push('Search must be a string no longer than 150 characters');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateLeadAssignment = (req, res, next) => {
  const { employeeId } = req.body;
  if (employeeId === undefined) return next(createError(400, 'Please provide an employeeId or null to unassign'));
  if (employeeId !== null && !mongoose.isValidObjectId(employeeId)) return next(createError(400, 'Invalid employee ID'));
  next();
};

const validateLeadNote = (req, res, next) => {
  const { message } = req.body;
  if (typeof message !== 'string' || !message.trim() || message.trim().length > 2000) {
    return next(createError(400, 'Note message must be between 1 and 2000 characters'));
  }
  next();
};

const validateEmployee = (req, res, next) => {
  const isCreate = req.method === 'POST';
  const {
    name,
    email,
    phone,
    position,
    department,
    role,
    salary,
    hireDate,
    isActive,
    address,
    status,
    gender,
    dateOfBirth,
    profilePhoto,
    emergencyContact,
  } = req.body;
  const errors = [];
  if (isCreate && (typeof name !== 'string' || !name.trim())) errors.push('Please provide an employee name');
  else if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 150 || !/^[a-zA-Z\s]+$/.test(name.trim()))) errors.push('Employee name must contain only letters and spaces and be up to 150 characters');
  if (isCreate && (typeof email !== 'string' || !email)) errors.push('Please provide an employee email');
  else if (email !== undefined && (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()))) errors.push('Please provide a valid email address');
  if (isCreate && (typeof department !== 'string' || !department.trim())) errors.push('Please provide a department');
  else if (department !== undefined && (typeof department !== 'string' || !department.trim() || department.trim().length > 100)) errors.push('Department cannot exceed 100 characters');
  if (isCreate && (role === undefined || role === null || role === '')) errors.push('Please provide a role');
  if (isCreate && (salary === undefined || salary === null || salary === '')) errors.push('Please provide a salary');
  if (isCreate && (hireDate === undefined || hireDate === null || hireDate === '')) errors.push('Please provide a joining date');
  for (const [field, value, max] of [['position', position, 100], ['department', department, 100], ['address', address, 500], ['profilePhoto', profilePhoto, 500]]) {
    if (value !== undefined && (typeof value !== 'string' || value.trim().length > max)) errors.push(`${field[0].toUpperCase()}${field.slice(1)} cannot exceed ${max} characters`);
  }
  if (phone !== undefined && phone !== '' && (typeof phone !== 'string' || !/^\d{10}$/.test(phone.trim()))) errors.push('Phone number must be exactly 10 digits');
  if (role !== undefined && !EMPLOYEE_ROLES.includes(role)) errors.push(`Role must be one of: ${EMPLOYEE_ROLES.join(', ')}`);
  if (salary !== undefined && (Number.isNaN(Number(salary)) || Number(salary) < 0)) errors.push('Salary must be a non-negative number');
  if (hireDate !== undefined && hireDate !== null && Number.isNaN(new Date(hireDate).getTime())) errors.push('Hire date must be a valid date');
  if (dateOfBirth !== undefined && dateOfBirth !== null && Number.isNaN(new Date(dateOfBirth).getTime())) errors.push('Date of birth must be a valid date');
  if (isActive !== undefined && typeof isActive !== 'boolean') errors.push('isActive must be a boolean');
  if (status !== undefined && !EMPLOYEE_STATUSES.includes(status)) errors.push(`Status must be one of: ${EMPLOYEE_STATUSES.join(', ')}`);
  if (gender !== undefined && !EMPLOYEE_GENDERS.includes(gender)) errors.push(`Gender must be one of: ${EMPLOYEE_GENDERS.join(', ')}`);
  if (emergencyContact !== undefined) {
    if (typeof emergencyContact !== 'object' || Array.isArray(emergencyContact)) {
      errors.push('Emergency contact must be an object');
    } else {
      if (emergencyContact.name !== undefined && (typeof emergencyContact.name !== 'string' || emergencyContact.name.trim().length > 150)) errors.push('Emergency contact name cannot exceed 150 characters');
      if (emergencyContact.phone !== undefined && emergencyContact.phone !== '' && (typeof emergencyContact.phone !== 'string' || !/^\d{10}$/.test(emergencyContact.phone.trim()))) errors.push('Emergency contact phone must be exactly 10 digits');
      if (emergencyContact.relation !== undefined && (typeof emergencyContact.relation !== 'string' || emergencyContact.relation.trim().length > 100)) errors.push('Emergency contact relation cannot exceed 100 characters');
    }
  }
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateEmployeeQuery = (req, res, next) => {
  const { page, limit, role, isActive, search, status, sortBy, sortOrder } = req.query;
  const errors = [];
  const positiveInteger = (value) => /^\d+$/.test(String(value)) && Number(value) > 0;
  if (page !== undefined && !positiveInteger(page)) errors.push('Page must be a positive integer');
  if (limit !== undefined && !positiveInteger(limit)) errors.push('Limit must be a positive integer');
  if (role !== undefined && !EMPLOYEE_ROLES.includes(role)) errors.push(`Role must be one of: ${EMPLOYEE_ROLES.join(', ')}`);
  if (isActive !== undefined && !['true', 'false'].includes(isActive)) errors.push('isActive must be true or false');
  if (search !== undefined && (typeof search !== 'string' || search.trim().length > 150)) errors.push('Search must be a string no longer than 150 characters');
  if (status !== undefined && !EMPLOYEE_STATUSES.includes(status)) errors.push(`Status must be one of: ${EMPLOYEE_STATUSES.join(', ')}`);
  if (sortBy !== undefined && !['name', 'department', 'position', 'role', 'hireDate', 'createdAt', 'salary', 'employeeId'].includes(sortBy)) errors.push('sortBy is invalid');
  if (sortOrder !== undefined && !['asc', 'desc'].includes(sortOrder)) errors.push('sortOrder must be asc or desc');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateAttendance = (req, res, next) => {
  const { date, status, checkIn, checkOut, remarks } = req.body;
  const errors = [];
  if (date !== undefined && Number.isNaN(new Date(date).getTime())) errors.push('Date must be valid');
  if (status !== undefined && !ATTENDANCE_STATUSES.includes(status)) errors.push(`Attendance status must be one of: ${ATTENDANCE_STATUSES.join(', ')}`);
  if (checkIn !== undefined && Number.isNaN(new Date(checkIn).getTime())) errors.push('Check-in must be a valid date/time');
  if (checkOut !== undefined && Number.isNaN(new Date(checkOut).getTime())) errors.push('Check-out must be a valid date/time');
  if (remarks !== undefined && (typeof remarks !== 'string' || remarks.length > 500)) errors.push('Remarks cannot exceed 500 characters');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateSalaryPayment = (req, res, next) => {
  const { amount, payPeriod, paymentDate, status, notes } = req.body;
  const errors = [];
  if (typeof amount !== 'number' || amount < 0) errors.push('Amount must be a non-negative number');
  if (typeof payPeriod !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(payPeriod)) errors.push('Pay period must use YYYY-MM format');
  if (paymentDate !== undefined && paymentDate !== null && Number.isNaN(new Date(paymentDate).getTime())) errors.push('Payment date must be valid');
  if (status !== undefined && !SALARY_PAYMENT_STATUSES.includes(status)) errors.push(`Payment status must be one of: ${SALARY_PAYMENT_STATUSES.join(', ')}`);
  if (notes !== undefined && (typeof notes !== 'string' || notes.length > 500)) errors.push('Notes cannot exceed 500 characters');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validatePerformanceReview = (req, res, next) => {
  const { reviewPeriod, rating, strengths, improvements, feedback } = req.body;
  const errors = [];
  if (typeof reviewPeriod !== 'string' || !reviewPeriod.trim() || reviewPeriod.length > 50) errors.push('Review period must be between 1 and 50 characters');
  if (typeof rating !== 'number' || rating < 1 || rating > 5) errors.push('Rating must be between 1 and 5');
  for (const [label, value, max] of [['Strengths', strengths, 2000], ['Improvements', improvements, 2000], ['Feedback', feedback, 3000]]) {
    if (value !== undefined && (typeof value !== 'string' || value.length > max)) errors.push(`${label} cannot exceed ${max} characters`);
  }
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateEmailTemplate = (req, res, next) => {
  const isCreate = req.method === 'POST';
  const { name, subject, html, description } = req.body;
  const errors = [];
  for (const [field, value, max] of [['name', name, 150], ['subject', subject, 200], ['html', html, 100000]]) {
    if (isCreate && (typeof value !== 'string' || !value.trim())) errors.push(`Please provide a template ${field}`);
    else if (value !== undefined && (typeof value !== 'string' || !value.trim() || value.length > max)) errors.push(`Template ${field} must be between 1 and ${max} characters`);
  }
  if (description !== undefined && (typeof description !== 'string' || description.length > 500)) errors.push('Template description cannot exceed 500 characters');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateEmailCampaign = (req, res, next) => {
  const { name, subject, html, templateId, recipients } = req.body;
  const errors = [];
  if (typeof name !== 'string' || !name.trim() || name.length > 150) errors.push('Campaign name must be between 1 and 150 characters');
  if (templateId !== undefined && !mongoose.isValidObjectId(templateId)) errors.push('Invalid template ID');
  if (!templateId && (typeof subject !== 'string' || !subject.trim() || subject.length > 200)) errors.push('Subject is required and cannot exceed 200 characters when no template is selected');
  if (!templateId && (typeof html !== 'string' || !html.trim() || html.length > 100000)) errors.push('HTML content is required and cannot exceed 100000 characters when no template is selected');
  if (subject !== undefined && (typeof subject !== 'string' || !subject.trim() || subject.length > 200)) errors.push('Subject must be between 1 and 200 characters');
  if (html !== undefined && (typeof html !== 'string' || !html.trim() || html.length > 100000)) errors.push('HTML content must be between 1 and 100000 characters');
  if (!Array.isArray(recipients) || recipients.length === 0 || recipients.length > 1000) errors.push('Recipients must contain between 1 and 1000 entries');
  else {
    recipients.forEach((recipient, index) => {
      const email = typeof recipient === 'string' ? recipient : recipient?.email;
      if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) errors.push(`Recipient ${index + 1} must have a valid email address`);
      if (typeof recipient === 'object' && recipient !== null) {
        if (recipient.name !== undefined && (typeof recipient.name !== 'string' || recipient.name.length > 150)) errors.push(`Recipient ${index + 1} name cannot exceed 150 characters`);
        if (recipient.variables !== undefined && (typeof recipient.variables !== 'object' || Array.isArray(recipient.variables))) errors.push(`Recipient ${index + 1} variables must be an object`);
      }
    });
  }
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateSchedule = (req, res, next) => {
  const date = new Date(req.body.scheduledAt);
  if (!req.body.scheduledAt || Number.isNaN(date.getTime()) || date <= new Date()) return next(createError(400, 'scheduledAt must be a future valid date/time'));
  next();
};

const WHATSAPP_PHONE_REGEX = /^\+?[1-9]\d{7,14}$/;
const validateWhatsAppRecipients = (recipients, errors) => {
  if (!Array.isArray(recipients) || recipients.length === 0 || recipients.length > 1000) {
    errors.push('Recipients must contain between 1 and 1000 entries');
    return;
  }
  recipients.forEach((recipient, index) => {
    if (!recipient || typeof recipient !== 'object' || !WHATSAPP_PHONE_REGEX.test(String(recipient.phone || ''))) errors.push(`Recipient ${index + 1} must have a valid E.164 phone number`);
    if (recipient?.name !== undefined && (typeof recipient.name !== 'string' || recipient.name.length > 150)) errors.push(`Recipient ${index + 1} name cannot exceed 150 characters`);
  });
};
const validateWhatsAppMessage = (req, res, next) => {
  const { phone, name, message } = req.body;
  const errors = [];
  if (!WHATSAPP_PHONE_REGEX.test(String(phone || ''))) errors.push('Phone must be a valid E.164 phone number');
  if (name !== undefined && (typeof name !== 'string' || name.length > 150)) errors.push('Name cannot exceed 150 characters');
  if (typeof message !== 'string' || !message.trim() || message.length > 4096) errors.push('Message must be between 1 and 4096 characters');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};
const validateWhatsAppCampaign = (req, res, next) => {
  const { name, message } = req.body;
  const errors = [];
  if (typeof name !== 'string' || !name.trim() || name.length > 150) errors.push('Campaign name must be between 1 and 150 characters');
  if (typeof message !== 'string' || !message.trim() || message.length > 4096) errors.push('Message must be between 1 and 4096 characters');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};
const validateWhatsAppBroadcast = (req, res, next) => {
  const errors = [];
  validateWhatsAppRecipients(req.body.recipients, errors);
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};

const validateReportQuery = (req, res, next) => {
  const { from, to, months } = req.query;
  const errors = [];
  if (from !== undefined && Number.isNaN(new Date(`${from}T00:00:00.000Z`).getTime())) errors.push('from must use YYYY-MM-DD format');
  if (to !== undefined && Number.isNaN(new Date(`${to}T00:00:00.000Z`).getTime())) errors.push('to must use YYYY-MM-DD format');
  if (from && to && new Date(from) > new Date(to)) errors.push('from date cannot be after to date');
  if (months !== undefined && (!/^\d+$/.test(String(months)) || Number(months) < 1 || Number(months) > 60)) errors.push('months must be an integer between 1 and 60');
  if (errors.length) return next(createError(400, errors.join(', ')));
  next();
};
const validateReportExport = (req, res, next) => {
  const { report, format } = req.query;
  const errors = [];
  if (!['daily', 'sales', 'revenue', 'customers', 'leads', 'campaigns', 'monthly'].includes(report)) {
    errors.push('report must be daily, sales, revenue, customers, leads, campaigns, or monthly');
  }
  if (!['pdf', 'excel'].includes(format)) errors.push('format must be pdf or excel');
  if (errors.length) return next(createError(400, errors.join(', ')));
  validateReportQuery(req, res, next);
};

// ------------------------------------------------------------
// Settings / Account validation
// ------------------------------------------------------------
const USER_ROLES_SETTINGS = ROLES;
const NON_ADMIN_ROLES = ROLES.filter((r) => r !== 'admin');
const LEAD_STATUSES_SETTINGS = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const CAMPAIGN_STATUSES_SETTINGS = ['draft', 'active', 'paused', 'completed'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'CNY', 'SGD', 'AED', 'BDT', 'PKR', 'LKR', 'NPR', 'SAR'];
const DATE_FORMATS = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD', 'DD-MM-YYYY'];

const validateProfile = (req, res, next) => {
  const errors = {};
  const { name, email, phone } = req.body;
  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 100)) {
    errors.name = 'Name must be between 1 and 100 characters';
  }
  if (email !== undefined && email.trim() !== '' && (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()))) {
    errors.email = 'Enter a valid email address.';
  }
  if (phone !== undefined && phone.trim() !== '' && (typeof phone !== 'string' || phone.trim().length > 20)) {
    errors.phone = 'Phone cannot exceed 20 characters';
  }
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'Profile validation failed', errors));
  next();
};

const validateChangePassword = (req, res, next) => {
  const errors = {};
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (typeof currentPassword !== 'string' || !currentPassword) {
    errors.currentPassword = 'Current password is required';
  }
  if (typeof newPassword !== 'string' || !newPassword || newPassword.length < 8) {
    errors.newPassword = 'New password must be at least 8 characters';
  }
  if (confirmPassword !== newPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'Password validation failed', errors));
  next();
};

const validateCompanySettings = (req, res, next) => {
  const errors = {};
  const { name, email, phone, address, website } = req.body;
  if (name !== undefined && (typeof name !== 'string' || name.trim().length > 200)) {
    errors.name = 'Company name cannot exceed 200 characters';
  }
  if (email !== undefined && email.trim() !== '' && (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()))) {
    errors.email = 'Enter a valid company email address.';
  }
  if (phone !== undefined && phone.trim() !== '' && (typeof phone !== 'string' || phone.trim().length > 30)) {
    errors.phone = 'Phone cannot exceed 30 characters';
  }
  if (address !== undefined && (typeof address !== 'string' || address.trim().length > 500)) {
    errors.address = 'Address cannot exceed 500 characters';
  }
  if (website !== undefined && website.trim() !== '' && (typeof website !== 'string' || website.trim().length > 200)) {
    errors.website = 'Website cannot exceed 200 characters';
  }
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'Company settings validation failed', errors));
  next();
};

const validateSystemSettings = (req, res, next) => {
  const errors = {};
  const { currency, timezone, dateFormat, defaultLeadStatus, defaultCampaignStatus } = req.body;
  if (currency !== undefined && !CURRENCIES.includes(currency)) {
    errors.currency = `Currency must be one of: ${CURRENCIES.join(', ')}`;
  }
  if (timezone !== undefined && (typeof timezone !== 'string' || !timezone.trim() || timezone.trim().length > 100)) {
    errors.timezone = 'Timezone must be a valid IANA timezone string';
  }
  if (dateFormat !== undefined && !DATE_FORMATS.includes(dateFormat)) {
    errors.dateFormat = `Date format must be one of: ${DATE_FORMATS.join(', ')}`;
  }
  if (defaultLeadStatus !== undefined && !LEAD_STATUSES_SETTINGS.includes(defaultLeadStatus)) {
    errors.defaultLeadStatus = `Default lead status must be one of: ${LEAD_STATUSES_SETTINGS.join(', ')}`;
  }
  if (defaultCampaignStatus !== undefined && !CAMPAIGN_STATUSES_SETTINGS.includes(defaultCampaignStatus)) {
    errors.defaultCampaignStatus = `Default campaign status must be one of: ${CAMPAIGN_STATUSES_SETTINGS.join(', ')}`;
  }
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'System settings validation failed', errors));
  next();
};

const validateCreateUser = (req, res, next) => {
  const errors = {};
  const { name, email, password, role, isActive } = req.body;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    errors.name = 'Name must be between 1 and 100 characters';
  }
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (typeof password !== 'string' || password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }
  if (role !== undefined && !NON_ADMIN_ROLES.includes(role)) {
    errors.role = `Role must be one of: ${NON_ADMIN_ROLES.join(', ')}`;
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    errors.isActive = 'isActive must be a boolean';
  }
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'User validation failed', errors));
  next();
};

const validateUpdateUser = (req, res, next) => {
  const errors = {};
  const { name, email, role, isActive, phone } = req.body;
  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 100)) {
    errors.name = 'Name must be between 1 and 100 characters';
  }
  if (email !== undefined && (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()))) {
    errors.email = 'Enter a valid email address.';
  }
  if (role !== undefined && !NON_ADMIN_ROLES.includes(role)) {
    errors.role = `Role must be one of: ${NON_ADMIN_ROLES.join(', ')}`;
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    errors.isActive = 'isActive must be a boolean';
  }
  if (phone !== undefined && (typeof phone !== 'string' || phone.trim().length > 20)) {
    errors.phone = 'Phone cannot exceed 20 characters';
  }
  const keys = Object.keys(errors);
  if (keys.length) return next(createError(400, 'User validation failed', errors));
  next();
};

module.exports = {
  validateCustomer,
  validateCustomerQuery,
  validateLead,
  validateLeadQuery,
  validateLeadAssignment,
  validateLeadNote,
  validateEmployee,
  validateEmployeeQuery,
  validateAttendance,
  validateSalaryPayment,
  validatePerformanceReview,
  validateEmailTemplate,
  validateEmailCampaign,
  validateSchedule,
  validateWhatsAppMessage,
  validateWhatsAppCampaign,
  validateWhatsAppBroadcast,
  validateCampaign,
  validateCampaignQuery,
  validateReportQuery,
  validateReportExport,
  validateProfile,
  validateChangePassword,
  validateCompanySettings,
  validateSystemSettings,
  validateCreateUser,
  validateUpdateUser,
};
