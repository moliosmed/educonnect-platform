import { AppError } from './errors.js';

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new AppError(400, 'Please check the submitted fields.', result.error.flatten()));
  }
  req.body = result.data;
  next();
};
