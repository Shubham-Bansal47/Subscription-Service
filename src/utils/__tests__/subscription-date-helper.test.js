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
      const date = new Date('2024-01-15');
      const result = addMonths(date, 1);
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-02-15');
    });

    it('should handle month boundaries correctly', () => {
      const date = new Date('2024-01-31');
      const result = addMonths(date, 1);
      // Jan 31 + 1 month = Feb 29 (2024 is leap year)
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-02-29');
    });

    it('should add multiple months', () => {
      const date = new Date('2024-01-15');
      const result = addMonths(date, 3);
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-04-15');
    });
  });

  describe('formatDateOnly', () => {
    it('should format date to YYYY-MM-DD', () => {
      const date = new Date('2024-01-15T10:30:00Z');
      const result = formatDateOnly(date);
      expect(result).toBe('2024-01-15');
    });
  });

  describe('getToday', () => {
    it('should return today in YYYY-MM-DD format', () => {
      const result = getToday();
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(result).toBe(moment().format('YYYY-MM-DD'));
    });
  });

  describe('isPausedExceeding90Days', () => {
    it('should return true if paused for more than 90 days', () => {
      const pausedAt = moment().subtract(91, 'days').toDate();
      expect(isPausedExceeding90Days(pausedAt)).toBe(true);
    });

    it('should return false if paused for less than 90 days', () => {
      const pausedAt = moment().subtract(89, 'days').toDate();
      expect(isPausedExceeding90Days(pausedAt)).toBe(false);
    });

    it('should return false if pausedAt is null', () => {
      expect(isPausedExceeding90Days(null)).toBe(false);
    });
  });

  describe('calculateNextBillingDate', () => {
    it('should calculate monthly billing date', () => {
      const fromDate = new Date('2024-01-15');
      const result = calculateNextBillingDate(fromDate, 'monthly');
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-02-15');
    });

    it('should calculate quarterly billing date', () => {
      const fromDate = new Date('2024-01-15');
      const result = calculateNextBillingDate(fromDate, 'quarterly');
      expect(moment(result).format('YYYY-MM-DD')).toBe('2024-04-15');
    });
  });
});
