const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { createError } = require('../utils/errorHelper');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPagination = (query) => {
  const page = Number.parseInt(query.page, 10) || 1;
  const limit = Math.min(Number.parseInt(query.limit, 10) || 10, 100);
  return { page, limit, skip: (page - 1) * limit };
};

const buildFilter = (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.assignedTo) filter.assignedTo = query.assignedTo;
  if (query.search && query.search.trim()) {
    const pattern = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }
  return filter;
};

const ensureActiveEmployee = async (employeeId) => {
  if (!mongoose.isValidObjectId(employeeId)) {
    throw createError(400, 'Invalid employee ID');
  }
  const employee = await Employee.findOne({ _id: employeeId, isActive: true });
  if (!employee) throw createError(404, 'Active employee not found');
  return employee;
};

// GET /api/leads/assignable-employees
// Returns only the fields needed by the lead assignment UI.
// Loads ACTIVE employees from the Employee collection.
const getAssignableEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find({ isActive: true })
      .select('name email role position department')
      .sort({ name: 1 })
      .lean();
    res.status(200).json({ status: 'success', data: { employees } });
  } catch (error) { next(error); }
};

// GET /api/leads
const getLeads = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = buildFilter(req.query);
    const sort = req.query.sort === 'asc' ? { createdAt: 1 } : { createdAt: -1 };
    const [total, leads] = await Promise.all([
      Lead.countDocuments(filter),
      Lead.find(filter)
        .populate('assignedTo', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ]);
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    res.status(200).json({
      status: 'success',
      message: 'Leads retrieved successfully',
      data: { leads, pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 } },
    });
  } catch (error) { next(error); }
};

// GET /api/leads/:id
const getLeadById = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('notes.addedBy', 'name email');
    if (!lead) return next(createError(404, 'Lead not found'));
    res.status(200).json({ status: 'success', message: 'Lead retrieved successfully', data: { lead } });
  } catch (error) { next(error); }
};

// POST /api/leads
const createLead = async (req, res, next) => {
  try {
    const { name, email, phone, source, status, assignedTo } = req.body;
    if (assignedTo) await ensureActiveEmployee(assignedTo);
    const normalizedEmail = (email || '').trim().toLowerCase();
    const existing = await Lead.findOne({ email: normalizedEmail });
    if (existing) return next(createError(400, 'A lead with this email already exists.'));
    const lead = await Lead.create({ name: name.trim(), email: normalizedEmail, phone: phone.trim(), source, status, assignedTo });
    res.status(201).json({ status: 'success', message: 'Lead created successfully', data: { lead } });
  } catch (error) { next(error); }
};

// PUT /api/leads/:id
const updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return next(createError(404, 'Lead not found'));
    const { name, email, phone, source, status, assignedTo } = req.body;
    if (assignedTo !== undefined && assignedTo !== null) await ensureActiveEmployee(assignedTo);
    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await Lead.findOne({ email: normalizedEmail, _id: { $ne: lead._id } });
      if (existing) return next(createError(400, 'A lead with this email already exists.'));
      lead.email = normalizedEmail;
    }
    if (name !== undefined) lead.name = name.trim();
    if (phone !== undefined) lead.phone = phone.trim();
    if (source !== undefined) lead.source = source;
    if (status !== undefined) lead.status = status;
    if (assignedTo !== undefined) lead.assignedTo = assignedTo || null;
    await lead.save();
    res.status(200).json({ status: 'success', message: 'Lead updated successfully', data: { lead } });
  } catch (error) { next(error); }
};

// PATCH /api/leads/:id/assign
const assignEmployee = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return next(createError(404, 'Lead not found'));
    const { employeeId } = req.body;
    if (employeeId !== null) await ensureActiveEmployee(employeeId);
    lead.assignedTo = employeeId;
    await lead.save();
    await lead.populate('assignedTo', 'name email');
    res.status(200).json({ status: 'success', message: employeeId ? 'Employee assigned successfully' : 'Employee unassigned successfully', data: { lead } });
  } catch (error) { next(error); }
};

// POST /api/leads/:id/notes
const addLeadNote = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return next(createError(404, 'Lead not found'));
    lead.notes.push({ message: req.body.message, addedBy: req.user._id });
    await lead.save();
    const note = lead.notes[lead.notes.length - 1];
    res.status(201).json({ status: 'success', message: 'Lead note added successfully', data: { note } });
  } catch (error) { next(error); }
};

// DELETE /api/leads/:id
const deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return next(createError(404, 'Lead not found'));
    await lead.deleteOne();
    res.status(200).json({ status: 'success', message: 'Lead deleted successfully', data: {} });
  } catch (error) { next(error); }
};

module.exports = { getLeads, getLeadById, createLead, updateLead, assignEmployee, addLeadNote, deleteLead, getAssignableEmployees };
