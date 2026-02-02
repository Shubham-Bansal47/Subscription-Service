/* eslint-disable no-unused-vars */
const httpStatus = require('http-status');
const { isCelebrateError } = require('celebrate');
const APIError = require('../utils/APIError');
const { logger } = require('../config/logger');

/**
 * Error handler. Send stacktrace only during development
 * @public
 */
const handler = (err, req, res, next) => {
  const response = {
    code: err.status,
    message: err.message || httpStatus[err.status],
    errors: err.errors,
    stack: err.stack,
  };

  res.status(err.status);
  res.json(response);
  res.end();
};
exports.handler = handler;

/**
 * If error is Validation Error, convert it.
 * @public
 */
exports.validationError = (err, req, res, next) => {
  // If this isn't a Celebrate error, send it to the next error handler
  if (!isCelebrateError(err)) {
    return next(err);
  }
  const stack = [...err.details?.values()].flatMap(item => item?.details);;

  const error = new APIError({
    message: stack.length ? stack[0]?.message : 'Validation Error',
    status: httpStatus.BAD_REQUEST,
    stack
  });

  return handler(error, req, res);
};

/**
 * If error is not an instanceOf APIError, convert it.
 * @public
 */
exports.converter = (err, req, res, next) => {
  let convertedError = err;

  if (!(err instanceof APIError)) {
    convertedError = new APIError({
      message: err.message,
      status: err.status,
      stack: err.stack,
    });
  }

  return handler(convertedError, req, res);
};

/**
 * Catch 404 and forward to error handler
 * @public
 */
exports.notFound = (req, res, next) => {
  const err = new APIError({
    message: 'Not found',
    status: httpStatus.NOT_FOUND,
  });
  return handler(err, req, res);
};

/**
 * Centralized error handling function for controllers
 * @param {Object} params - Parameters object
 * @param {Object} params.error - The error object
 * @param {Object} params.req - Express request object
 * @param {Object} params.res - Express response object
 * @param {Object} params.logger - Logger instance
 * @param {string} params.functionName - Name of the function where error occurred
 * @param {Object} params.additionalContext - Additional context to log (optional)
 * @returns {Object} Express response
 */
exports.customizeCatchErrorFunction = ({
  error,
  req,
  res,
  functionName,
  additionalContext = {},
}) => {
  // Build logging context
  const logContext = {
    functionName,
    error: error,
    message: error.message,
    stack: error.stack,
    ...additionalContext,
  };

  // Add request parameters if available
  if (req.params) {
    logContext.params = req.params;
  }
  if (req.query) {
    logContext.query = req.query;
  }
  if (req.body && Object.keys(req.body).length > 0) {
    logContext.body = req.body;
  }

  // Log the error
  logger.error(`Error in ${functionName}`, logContext);

  // Handle specific error types
  if (error.constructor.name === 'APIError') {
    return res.status(error.status || 400).json({
      message: error.message,
    });
  }

  // Handle validation errors
  if (error.name === 'ValidationError' || error.name === 'SequelizeValidationError') {
    return res.status(400).json({
      message: 'Validation error',
      error: error.message,
    });
  }

  // Handle database errors
  if (error.name === 'SequelizeDatabaseError') {
    return res.status(500).json({
      message: 'Database Error',
      error: process.env.NODE_ENV === 'uat' ? error.message : 'Internal server error',
    });
  }

  // Default error response
  return res.status(500).json({
    message: 'Something went wrong',
    error: process.env.NODE_ENV === 'uat' ? error.message : 'Internal server error',
  });
};
