const reportsService = require('../services/reports.service');

const getProjectReport = async (req, res, next) => {
  try {
    const report = await reportsService.getProjectReport(parseInt(req.params.projectId), req.user);
    res.json(report);
  } catch (err) {
    next(err);
  }
};

const getPublicProjectReport = async (req, res, next) => {
  try {
    const report = await reportsService.getPublicProjectReport(parseInt(req.params.projectId));
    res.json(report);
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjectReport, getPublicProjectReport };
