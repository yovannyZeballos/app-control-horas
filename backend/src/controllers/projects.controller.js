const { validationResult } = require('express-validator');
const projectsService = require('../services/projects.service');

const getProjects = async (req, res, next) => {
  try {
    const projects = await projectsService.findAll(req.user.id, req.user.role);
    res.json(projects);
  } catch (err) {
    next(err);
  }
};

const getProject = async (req, res, next) => {
  try {
    const project = await projectsService.findById(parseInt(req.params.id), req.user);
    res.json(project);
  } catch (err) {
    next(err);
  }
};

const createProject = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { name, description, requirementPrefix } = req.body;
    const project = await projectsService.create({ name, description, requirementPrefix }, req.user.id);
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
};

const updateProject = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const project = await projectsService.update(parseInt(req.params.id), req.body, req.user);
    res.json(project);
  } catch (err) {
    next(err);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    await projectsService.remove(parseInt(req.params.id), req.user);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject };
