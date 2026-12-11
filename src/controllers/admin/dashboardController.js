// "Resumen" del panel de administración.
const dashboardService = require('../../services/dashboardService');

const dashboardController = {
  async index(req, res) {
    const dashboard = await dashboardService.getDashboard();
    res.render('admin/dashboard', { title: 'Resumen | Admin ReeadNi', ...dashboard });
  }
};

module.exports = dashboardController;
