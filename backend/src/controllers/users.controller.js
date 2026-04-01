const { validationResult } = require('express-validator');
const usersService = require('../services/users.service');

const getUsers = async (req, res, next) => {
  try {
    const users = await usersService.findAll(req.user.id);
    res.json(users);
  } catch (err) {
    next(err);
  }
};

const getUser = async (req, res, next) => {
  try {
    const user = await usersService.findById(parseInt(req.params.id), req.user);
    res.json(user);
  } catch (err) {
    next(err);
  }
};

const createUser = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { name, email, password } = req.body;
    const user = await usersService.create({ name, email, password, adminId: req.user.id });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const user = await usersService.update(parseInt(req.params.id), req.body, req.user);
    res.json(user);
  } catch (err) {
    next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    await usersService.remove(parseInt(req.params.id), req.user);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { getUsers, getUser, createUser, updateUser, deleteUser };
