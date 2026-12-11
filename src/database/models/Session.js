// Modelo de la tabla `sessions`: lo usa connect-session-sequelize para guardar las sesiones
// en MySQL (ver src/app.js). La app no lo usa directamente.
module.exports = (sequelize, DataTypes) => {
  const Session = sequelize.define('Session', {
    sid: { type: DataTypes.STRING(64), primaryKey: true },
    expires: { type: DataTypes.DATE, allowNull: true },
    data: { type: DataTypes.TEXT, allowNull: true }
  }, {
    tableName: 'sessions'
  });

  return Session;
};
