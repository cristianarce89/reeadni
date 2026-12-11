// Modelo de la tabla `users`.
const ROLES = ['customer', 'admin'];

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      // Un "setter" se ejecuta cada vez que se asigna el valor: el correo siempre queda normalizado
      set(value) {
        this.setDataValue('email', String(value).trim().toLowerCase());
      }
    },
    password: { type: DataTypes.CHAR(60), allowNull: false },
    cellphone: { type: DataTypes.STRING(20), allowNull: false },
    address: { type: DataTypes.STRING(100), allowNull: false },
    image: { type: DataTypes.STRING(255), allowNull: true },
    role: {
      type: DataTypes.ENUM(...ROLES),
      allowNull: false,
      defaultValue: 'customer'
    },
    // Campo calculado: en las vistas basta con `currentUser.isAdmin`
    isAdmin: {
      type: DataTypes.VIRTUAL,
      get() {
        return this.role === 'admin';
      }
    }
  }, {
    tableName: 'users',

    // Por defecto, NINGUNA consulta trae la contraseña: así no se puede filtrar por descuido.
    defaultScope: {
      attributes: { exclude: ['password'] }
    },
    // Solo el login la pide explícitamente con User.scope('withPassword')
    scopes: {
      withPassword: { attributes: { include: ['password'] } }
    }
  });

  User.ROLES = ROLES;

  User.associate = models => {
    // Un usuario tiene muchos pedidos
    User.hasMany(models.Order, { as: 'orders', foreignKey: 'userId' });
  };

  return User;
};
