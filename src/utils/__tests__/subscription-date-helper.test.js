const {
  addMonths,
  formatDateOnly,
  getToday,
  isPausedExceeding90Days,
  calculateNextBillingDate,
} = require('../subscription-date-helper');
const moment = require('moment-timezone');

describe('Subscription Date Helper', () => {
  describe('addMonths', () => {
    it('should add months correctly', () => {
      // Arrange
      const date = new Date('2024-01-15');
      const monthsToAdd = 1;

      // Act
      const result = addMonths(date, monthsToAdd);

      // Assert
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-02-15');
    });

    it('should handle month boundaries correctly', () => {
      // Arrange
      const date = new Date('2024-01-31');
      const monthsToAdd = 1;

      // Act
      const result = addMonths(date, monthsToAdd);

      // Assert
      // Jan 31 + 1 month = Feb 29 (2024 is leap year)
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-02-29');
    });

    it('should add multiple months', () => {
      // Arrange
      const date = new Date('2024-01-15');
      const monthsToAdd = 3;

      // Act
      const result = addMonths(date, monthsToAdd);

      // Assert
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-04-15');
    });
  });

  describe('formatDateOnly', () => {
    it('should format date to YYYY-MM-DD', () => {
      // Arrange
      const date = new Date('2024-01-15T10:30:00Z');

      // Act
      const result = formatDateOnly(date);

      // Assert
      expect(result).toBe('2024-01-15');
    });
  });

  describe('getToday', () => {
    it('should return today in YYYY-MM-DD format', () => {
      // Arrange
      const expectedFormat = /^\d{4}-\d{2}-\d{2}$/;
      const expectedValue = moment().format('YYYY-MM-DD');

      // Act
      const result = getToday();

      // Assert
      expect(result).toMatch(expectedFormat);
      expect(result).toBe(expectedValue);
    });
  });

  describe('isPausedExceeding90Days', () => {
    it('should return true if paused for more than 90 days', () => {
      // Arrange
      const pausedAt = moment().subtract(91, 'days').toDate();

      // Act
      const result = isPausedExceeding90Days(pausedAt);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false if paused for less than 90 days', () => {
      // Arrange
      const pausedAt = moment().subtract(89, 'days').toDate();

      // Act
      const result = isPausedExceeding90Days(pausedAt);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false if pausedAt is null', () => {
      // Arrange
      const pausedAt = null;

      // Act
      const result = isPausedExceeding90Days(pausedAt);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('calculateNextBillingDate', () => {
    it('should calculate monthly billing date', () => {
      // Arrange
      const fromDate = new Date('2024-01-15');
      const frequency = 'monthly';

      // Act
      const result = calculateNextBillingDate(fromDate, frequency);

      // Assert
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-02-15');
    });

    it('should calculate quarterly billing date', () => {
      // Arrange
      const fromDate = new Date('2024-01-15');
      const frequency = 'quarterly';

      // Act
      const result = calculateNextBillingDate(fromDate, frequency);

      // Assert
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-04-15');
    });
  });
});
