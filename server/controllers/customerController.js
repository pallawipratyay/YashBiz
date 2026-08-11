// ============================================================
//  YashBiz Marketing - Customer Controller
//  Handles the customer management business logic:
//    - getCustomers:     GET /api/customers (list with search,
//                        filtering, pagination, sorting)
//    - getCustomerById:  GET /api/customers/:id (view single)
//    - createCustomer:   POST /api/customers (add)
//    - updateCustomer:   PUT /api/customers/:id (edit)
//    - deleteCustomer:   DELETE /api/customers/:id (delete)
// ============================================================

const Customer = require('../models/Customer');
const { createError } = require('../utils/errorHelper');

const normalizeCustomerPayload = (body = {}) => ({
  name: body.name,
  email: body.email ? String(body.email).trim().toLowerCase() : undefined,
  phone: body.phone !== undefined ? String(body.phone).trim() : undefined,
  company: body.company !== undefined ? String(body.company).trim() : undefined,
  status: body.status,
  notes: Array.isArray(body.notes) ? body.notes.filter((note) => note && note.message).map((note) => ({ message: String(note.message).trim(), createdAt: note.createdAt || new Date() })) : undefined,
});

const buildCustomerTimeline = (customer) => {
  const timeline = [];

  timeline.push({
    type: 'created',
    title: 'Customer record created',
    message: `${customer.name} was added to the CRM.`,
    createdAt: customer.createdAt,
  });

  if (customer.updatedAt && customer.updatedAt.getTime() !== customer.createdAt.getTime()) {
    timeline.push({
      type: 'updated',
      title: 'Customer record updated',
      message: `${customer.name} was last edited in the CRM.`,
      createdAt: customer.updatedAt,
    });
  }

  if (Array.isArray(customer.notes) && customer.notes.length) {
    customer.notes.forEach((note) => {
      timeline.push({
        type: 'note',
        title: 'Customer note',
        message: note.message,
        createdAt: note.createdAt,
      });
    });
  }

  return timeline.sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt));
};

// Escape user input before using it in a regular expression. This makes a
// search for e.g. "ACME (India)" a literal search rather than a regex query.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ------------------------------------------------------------
// Helper: Build a MongoDB filter from query params
// Supports searching by name/email/company/phone and
// filtering by status.
// ------------------------------------------------------------
const buildFilter = (query) => {
  const filter = {};

  // Search term across multiple text fields
  if (query.search && query.search.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { company: searchRegex },
      { phone: searchRegex },
    ];
  }

  // Filter by status
  if (query.status) {
    filter.status = query.status;
  }

  return filter;
};

// ------------------------------------------------------------
// Helper: Parse pagination params with sane defaults
// ------------------------------------------------------------
const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// ------------------------------------------------------------
// @desc    Get all customers (with search, filter, pagination)
// @route   GET /api/customers
// @access  Private (admin)
// ------------------------------------------------------------
const getCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = buildFilter(req.query);

    // Sort by createdAt descending by default
    const sort = req.query.sort === 'asc' ? { createdAt: 1 } : { createdAt: -1 };

    // Run count + query in parallel
    const [total, customers] = await Promise.all([
      Customer.countDocuments(filter),
      Customer.find(filter).sort(sort).skip(skip).limit(limit),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      status: 'success',
      message: 'Customers retrieved successfully',
      data: {
        customers,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ------------------------------------------------------------
// @desc    Get a single customer by ID
// @route   GET /api/customers/:id
// @access  Private (admin)
// ------------------------------------------------------------
const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return next(createError(404, 'Customer not found'));
    }

    const detailCustomer = customer.toObject();
    detailCustomer.timeline = buildCustomerTimeline(customer);

    res.status(200).json({
      status: 'success',
      message: 'Customer retrieved successfully',
      data: { customer: detailCustomer },
    });
  } catch (error) {
    next(error);
  }
};

// ------------------------------------------------------------
// @desc    Create a new customer
// @route   POST /api/customers
// @access  Private (admin)
// ------------------------------------------------------------
const createCustomer = async (req, res, next) => {
  try {
    const payload = normalizeCustomerPayload(req.body);

    if (!payload.name || !payload.name.trim()) {
      return next(createError(400, 'Please provide a customer name'));
    }

    if (!payload.email) {
      return next(createError(400, 'Please provide a customer email'));
    }

    const existing = await Customer.findOne({ email: payload.email });
    if (existing) {
      return next(createError(400, 'A customer with this email already exists'));
    }

    const customer = await Customer.create({
      ...payload,
      notes: Array.isArray(payload.notes) ? payload.notes : [],
    });

    res.status(201).json({
      status: 'success',
      message: 'Customer created successfully',
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

// ------------------------------------------------------------
// @desc    Update an existing customer
// @route   PUT /api/customers/:id
// @access  Private (admin)
// ------------------------------------------------------------
const updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return next(createError(404, 'Customer not found'));
    }

    const payload = normalizeCustomerPayload(req.body);

    if (payload.email && payload.email !== customer.email) {
      const existing = await Customer.findOne({
        email: payload.email,
        _id: { $ne: customer._id },
      });
      if (existing) {
        return next(createError(400, 'A customer with this email already exists'));
      }
    }

    if (payload.name !== undefined) customer.name = payload.name;
    if (payload.email !== undefined) customer.email = payload.email;
    if (payload.phone !== undefined) customer.phone = payload.phone;
    if (payload.company !== undefined) customer.company = payload.company;
    if (payload.status !== undefined) customer.status = payload.status;
    if (Array.isArray(payload.notes) && payload.notes.length) {
      customer.notes = [...customer.notes, ...payload.notes];
    }

    await customer.save();

    res.status(200).json({
      status: 'success',
      message: 'Customer updated successfully',
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

// ------------------------------------------------------------
// @desc    Delete a customer
// @route   DELETE /api/customers/:id
// @access  Private (admin)
// ------------------------------------------------------------
const deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return next(createError(404, 'Customer not found'));
    }

    await customer.deleteOne();

    res.status(200).json({
      status: 'success',
      message: 'Customer deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

const addCustomerNote = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return next(createError(404, 'Customer not found'));

    const message = String(req.body.message || '').trim();
    if (!message) return next(createError(400, 'Please provide a customer note'));

    customer.notes.push({ message, createdAt: new Date() });
    await customer.save();

    res.status(201).json({
      status: 'success',
      message: 'Customer note added successfully',
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

const deleteCustomerNote = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return next(createError(404, 'Customer not found'));

    customer.notes = customer.notes.filter((note) => note._id.toString() !== req.params.noteId);
    await customer.save();

    res.status(200).json({
      status: 'success',
      message: 'Customer note deleted successfully',
      data: { customer },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  addCustomerNote,
  deleteCustomerNote,
};
