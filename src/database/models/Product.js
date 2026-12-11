// Modelo de la tabla `products`.
module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define('Product', {
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    color: { type: DataTypes.STRING(30), allowNull: false },
    // Código de modelo: los productos con el mismo código son colores del mismo tenis
    styleCode: {
      type: DataTypes.STRING(40),
      allowNull: true,
      // Setter: "  adi-perf " se guarda como "ADI-PERF"; vacío se guarda como NULL
      set(value) {
        const code = String(value ?? '').trim().toUpperCase();
        this.setDataValue('styleCode', code || null);
      }
    },
    price: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    compareAtPrice: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 5 },
    image: { type: DataTypes.STRING(255), allowNull: false },
    // Filas del giro 360°: 1 = solo horizontal; más filas = también se inclina en vertical
    spinRows: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },

    // Campo VIRTUAL: no existe en la tabla, se calcula al leerlo.
    // Así el descuento nunca puede contradecir a los precios.
    discountPercent: {
      type: DataTypes.VIRTUAL,
      get() {
        const before = this.getDataValue('compareAtPrice');
        const now = this.getDataValue('price');
        if (!before || before <= now) return 0;
        return Math.round(((before - now) / before) * 100);
      }
    },

    // Fotos para la galería del detalle: la principal + las tomas extra (requiere incluir `images`)
    galleryImages: {
      type: DataTypes.VIRTUAL,
      get() {
        const extra = (this.images || []).filter(image => image.kind === 'gallery').map(image => image.url);
        return [this.getDataValue('image'), ...extra];
      }
    },

    // Cuadros del giro 360°, en orden. Vacío = el producto no tiene 360°
    spinImages: {
      type: DataTypes.VIRTUAL,
      get() {
        return (this.images || []).filter(image => image.kind === 'spin').map(image => image.url);
      }
    },

    // Unidades disponibles sumando todas las tallas (requiere incluir `sizes`)
    totalStock: {
      type: DataTypes.VIRTUAL,
      get() {
        const sizes = this.sizes || [];
        return sizes.reduce((sum, size) => sum + (size.ProductSize?.stock || 0), 0);
      }
    }
  }, {
    tableName: 'products'
  });

  Product.associate = models => {
    // Cada producto pertenece a una categoría y a una marca (la FK está en products)
    Product.belongsTo(models.Category, { as: 'category', foreignKey: 'categoryId' });
    Product.belongsTo(models.Brand, { as: 'brand', foreignKey: 'brandId' });

    // Uno a muchos: tomas de la galería y cuadros del 360° (la principal sigue en `image`)
    Product.hasMany(models.ProductImage, { as: 'images', foreignKey: 'productId' });

    // Muchos a muchos con deportes (Baloncesto, Running, Voleibol). La tabla intermedia solo
    // une ids, sin datos propios: basta con su nombre en `through` (no necesita modelo)
    Product.belongsToMany(models.Sport, {
      through: 'product_sports',
      as: 'sports',
      foreignKey: 'productId',
      otherKey: 'sportId',
      timestamps: false
    });

    // Muchos a muchos con tallas, a través de la tabla intermedia con stock
    Product.belongsToMany(models.Size, {
      through: models.ProductSize,
      as: 'sizes',
      foreignKey: 'productId',
      otherKey: 'sizeId'
    });
  };

  return Product;
};
