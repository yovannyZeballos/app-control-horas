const errorHandler = (err, req, res, _next) => {
  console.error(err);

  if (err.code === '23505') {
    return res.status(409).json({ message: 'Record already exists', detail: err.detail });
  }
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Referenced record not found', detail: err.detail });
  }

  const status = err.status || 500;
  const message = err.message || 'Internal server error';
  res.status(status).json({ message });
};

module.exports = { errorHandler };
