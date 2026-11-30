const Measurement = require('../models/Measurement');

class MeasurementValidationService {
  /**
   * Evaluates biological plausibility and suspicious flags
   * @param {Object} currentMeasurement
   * @param {string} childId
   */
  static async validateMeasurement(currentMeasurement, childId) {
    const flags = [];

    const { weightKg, heightCm, ageInMonths } = currentMeasurement;

    // 1. Absolute physiological bounds
    if (weightKg < 1.0 || weightKg > 90) {
      flags.push({
        flagType: 'PHYSIOLOGICALLY_IMPLAUSIBLE',
        severity: 'CRITICAL',
        reason: `Weight (${weightKg} kg) is physiologically implausible for child age ${ageInMonths} months.`
      });
    }

    if (heightCm < 30 || heightCm > 180) {
      flags.push({
        flagType: 'PHYSIOLOGICALLY_IMPLAUSIBLE',
        severity: 'CRITICAL',
        reason: `Height (${heightCm} cm) is outside plausible physiological human ranges.`
      });
    }

    // 2. Suspicious round numbers (potential fabrication/guesswork in field)
    if (weightKg % 5 === 0 && heightCm % 10 === 0) {
      flags.push({
        flagType: 'SUSPICIOUS_ROUND_NUMBER',
        severity: 'LOW',
        reason: 'Measurement values are suspiciously exact round multiples, suggesting estimated reporting.'
      });
    }

    // 3. Historical trend comparison
    const previous = await Measurement.findOne({ child: childId })
      .sort({ measurementDate: -1 })
      .lean();

    if (previous) {
      // Height shrinkage
      if (heightCm < previous.heightCm - 1.5) {
        flags.push({
          flagType: 'HEIGHT_SHRINKAGE',
          severity: 'HIGH',
          reason: `Current height (${heightCm} cm) is less than recorded previous height (${previous.heightCm} cm).`
        });
      }

      // Rapid weight loss (>15% in <60 days)
      const dayDiff = Math.abs(new Date(currentMeasurement.measurementDate || Date.now()) - new Date(previous.measurementDate)) / (1000 * 60 * 60 * 24);
      if (dayDiff <= 60 && previous.weightKg > 0) {
        const pctChange = ((currentMeasurement.weightKg - previous.weightKg) / previous.weightKg) * 100;
        if (pctChange < -15) {
          flags.push({
            flagType: 'RAPID_WEIGHT_LOSS',
            severity: 'CRITICAL',
            reason: `Severe weight loss of ${Math.abs(pctChange).toFixed(1)}% detected in ${Math.round(dayDiff)} days.`
          });
        } else if (pctChange > 25) {
          flags.push({
            flagType: 'RAPID_WEIGHT_GAIN',
            severity: 'MEDIUM',
            reason: `Unusual rapid weight gain of ${pctChange.toFixed(1)}% detected in ${Math.round(dayDiff)} days.`
          });
        }
      }
    }

    return {
      isValid: flags.filter(f => f.severity === 'CRITICAL').length === 0,
      flags
    };
  }
}

module.exports = MeasurementValidationService;
