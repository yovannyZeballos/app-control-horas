const pool = require('../config/database');
const projectsService = require('./projects.service');

async function getProjectReport(projectId, requestingUser) {
  const project = await projectsService.findById(projectId, requestingUser);

  // Get all requirements with their deduction details
  const requirementsResult = await pool.query(
    `SELECT
       r.id,
       r.code,
       r.description,
       r.hours as planned_hours,
       r.created_at,
       COALESCE(
         json_agg(
           json_build_object(
             'bag_id', d.hour_bag_id,
             'hours_deducted', d.hours_deducted,
             'hourly_rate', hb.hourly_rate,
             'amount', d.hours_deducted * hb.hourly_rate
           )
         ) FILTER (WHERE d.id IS NOT NULL),
         '[]'
       ) as deductions
     FROM requirements r
     LEFT JOIN hour_bag_deductions d ON d.requirement_id = r.id
     LEFT JOIN hour_bags hb ON hb.id = d.hour_bag_id
     WHERE r.project_id = $1
     GROUP BY r.id
     ORDER BY r.created_at ASC`,
    [projectId]
  );

  // Get all hour bags for the project
  const bagsResult = await pool.query(
    `SELECT hb.*,
       (hb.total_hours - hb.remaining_hours) as used_hours,
       (hb.total_hours - hb.remaining_hours) * hb.hourly_rate as used_amount,
       hb.total_hours * hb.hourly_rate as total_amount,
       hb.remaining_hours * hb.hourly_rate as remaining_amount
     FROM hour_bags hb
     WHERE hb.project_id = $1
     ORDER BY hb.created_at ASC`,
    [projectId]
  );

  const requirements = requirementsResult.rows.map(r => {
    const totalHoursConsumed = r.deductions.reduce(
      (sum, d) => sum + Number(d.hours_deducted), 0
    );
    const totalAmountConsumed = r.deductions.reduce(
      (sum, d) => sum + Number(d.amount), 0
    );
    return {
      ...r,
      hours_consumed: totalHoursConsumed,
      amount_consumed: totalAmountConsumed,
    };
  });

  const bags = bagsResult.rows;

  const summary = {
    total_planned_hours: requirements.reduce((sum, r) => sum + Number(r.planned_hours), 0),
    total_hours_in_bags: bags.reduce((sum, b) => sum + Number(b.total_hours), 0),
    total_remaining_hours: bags.reduce((sum, b) => sum + Number(b.remaining_hours), 0),
    total_consumed_hours: bags.reduce((sum, b) => sum + Number(b.used_hours), 0),
    total_consumed_amount: bags.reduce((sum, b) => sum + Number(b.used_amount), 0),
    total_remaining_amount: bags.reduce((sum, b) => sum + Number(b.remaining_amount), 0),
    total_bag_amount: bags.reduce((sum, b) => sum + Number(b.total_amount), 0),
  };

  return { project, requirements, bags, summary };
}

async function getPublicProjectReport(projectId) {
  const projectResult = await pool.query(
    `SELECT p.*, u.name as owner_name,
       COALESCE(SUM(hb.total_hours), 0) as total_bag_hours,
       COALESCE(SUM(hb.remaining_hours), 0) as remaining_bag_hours
     FROM projects p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN hour_bags hb ON hb.project_id = p.id
     WHERE p.id = $1
     GROUP BY p.id, u.name`,
    [projectId]
  );

  if (projectResult.rows.length === 0) {
    const err = new Error('Project not found');
    err.status = 404;
    throw err;
  }

  const project = projectResult.rows[0];

  const requirementsResult = await pool.query(
    `SELECT
       r.id,
       r.code,
       r.description,
       r.hours as planned_hours,
       r.created_at,
       COALESCE(
         json_agg(
           json_build_object(
             'bag_id', d.hour_bag_id,
             'hours_deducted', d.hours_deducted,
             'hourly_rate', hb.hourly_rate,
             'amount', d.hours_deducted * hb.hourly_rate
           )
         ) FILTER (WHERE d.id IS NOT NULL),
         '[]'
       ) as deductions
     FROM requirements r
     LEFT JOIN hour_bag_deductions d ON d.requirement_id = r.id
     LEFT JOIN hour_bags hb ON hb.id = d.hour_bag_id
     WHERE r.project_id = $1
     GROUP BY r.id
     ORDER BY r.created_at ASC`,
    [projectId]
  );

  const bagsResult = await pool.query(
    `SELECT hb.*,
       (hb.total_hours - hb.remaining_hours) as used_hours,
       (hb.total_hours - hb.remaining_hours) * hb.hourly_rate as used_amount,
       hb.total_hours * hb.hourly_rate as total_amount,
       hb.remaining_hours * hb.hourly_rate as remaining_amount
     FROM hour_bags hb
     WHERE hb.project_id = $1
     ORDER BY hb.created_at ASC`,
    [projectId]
  );

  const requirements = requirementsResult.rows.map(r => {
    const totalHoursConsumed = r.deductions.reduce(
      (sum, d) => sum + Number(d.hours_deducted), 0
    );
    const totalAmountConsumed = r.deductions.reduce(
      (sum, d) => sum + Number(d.amount), 0
    );
    return { ...r, hours_consumed: totalHoursConsumed, amount_consumed: totalAmountConsumed };
  });

  const bags = bagsResult.rows;

  const summary = {
    total_planned_hours: requirements.reduce((sum, r) => sum + Number(r.planned_hours), 0),
    total_hours_in_bags: bags.reduce((sum, b) => sum + Number(b.total_hours), 0),
    total_remaining_hours: bags.reduce((sum, b) => sum + Number(b.remaining_hours), 0),
    total_consumed_hours: bags.reduce((sum, b) => sum + Number(b.used_hours), 0),
    total_consumed_amount: bags.reduce((sum, b) => sum + Number(b.used_amount), 0),
    total_remaining_amount: bags.reduce((sum, b) => sum + Number(b.remaining_amount), 0),
    total_bag_amount: bags.reduce((sum, b) => sum + Number(b.total_amount), 0),
  };

  return { project, requirements, bags, summary };
}

module.exports = { getProjectReport, getPublicProjectReport };
