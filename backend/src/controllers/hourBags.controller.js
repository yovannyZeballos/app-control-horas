const { validationResult } = require('express-validator');
const hourBagsService = require('../services/hourBags.service');

const getHourBags = async (req, res, next) => {
  try {
    const bags = await hourBagsService.findByProject(parseInt(req.params.projectId), req.user);
    res.json(bags);
  } catch (err) {
    next(err);
  }
};

const getHourBag = async (req, res, next) => {
  try {
    const bag = await hourBagsService.findById(parseInt(req.params.id), req.user);
    res.json(bag);
  } catch (err) {
    next(err);
  }
};

const createHourBag = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { totalHours, hourlyRate, description } = req.body;
    const bag = await hourBagsService.create(
      { projectId: parseInt(req.params.projectId), totalHours, hourlyRate, description },
      req.user
    );
    res.status(201).json(bag);
  } catch (err) {
    next(err);
  }
};

const updateHourBag = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const bag = await hourBagsService.update(parseInt(req.params.id), req.body, req.user);
    res.json(bag);
  } catch (err) {
    next(err);
  }
};

const deleteHourBag = async (req, res, next) => {
  try {
    await hourBagsService.remove(parseInt(req.params.id), req.user);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { getHourBags, getHourBag, createHourBag, updateHourBag, deleteHourBag };
