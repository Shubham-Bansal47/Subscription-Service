const { Joi } = require('celebrate');

const customJoi = Joi.defaults((schema) =>
  schema.options({
    abortEarly: false,
    errors: {
      wrap: {
        label: false,
        array: false,
      },
    },
  })
);

module.exports = {
  customJoi,
};
