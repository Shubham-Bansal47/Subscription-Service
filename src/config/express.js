const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { middlewareLogger } = require('./logger');
const routes = require('../routes');
const error = require('../middlewares/error');
const { apiLimiter } = require('../middlewares/rateLimit');

/**
 * Express instance
 * @public
 */
const app = express();

// parse body params and attache them to req.body
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// request logging. dev: console | production: file
app.use(middlewareLogger);

// enable CORS - Cross Origin Resource Sharing
app.use(cors());

// apply rate limiting to all API routes
app.use(apiLimiter);

// mount api routes
app.use(routes);

app.use(error.validationError);

// if error is not an instanceOf APIError, convert it.
app.use(error.converter);

// catch 404 and forward to error handler
app.use(error.notFound);

// error handler, send stacktrace only during development
app.use(error.handler);

module.exports = app;
