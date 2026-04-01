const { validationResult } = require('express-validator');
const requirementsService = require('../services/requirements.service');

const getRequirements = async (req, res, next) => {
  try {
    const requirements = await requirementsService.findByProject(
      parseInt(req.params.projectId),
      req.user
    );
    res.json(requirements);
  } catch (err) {
    next(err);
  }
};

const getRequirement = async (req, res, next) => {
  try {
    const requirement = await requirementsService.findById(parseInt(req.params.id), req.user);
    res.json(requirement);
  } catch (err) {
    next(err);
  }
};

const createRequirement = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { description, hours } = req.body;
    const requirement = await requirementsService.create(
      { projectId: parseInt(req.params.projectId), description, hours },
      req.user
    );
    res.status(201).json(requirement);
  } catch (err) {
    next(err);
  }
};

const updateRequirement = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const requirement = await requirementsService.update(
      parseInt(req.params.id),
      req.body,
      req.user
    );
    res.json(requirement);
  } catch (err) {
    next(err);
  }
};

const deleteRequirement = async (req, res, next) => {
  try {
    await requirementsService.remove(parseInt(req.params.id), req.user);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRequirements,
  getRequirement,
  createRequirement,
  updateRequirement,
  deleteRequirement,
};
