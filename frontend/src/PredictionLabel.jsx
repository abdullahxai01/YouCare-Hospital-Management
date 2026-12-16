const names = {
  linear_regression: 'AI Prediction · Linear Regression',
  historical_average: 'Statistical Estimate · Historical Average',
  default_estimate: 'Default Estimate · Limited Data',
  moving_average: 'Statistical Estimate · Moving Average',
  insufficient_data: 'Insufficient Historical Data',
}

export default function PredictionLabel({ result }) {
  return <small className="text-secondary d-block">
    {names[result.predictionMethod]} · {result.historicalSampleCount} samples · {result.meanAbsoluteError === null ? 'Not enough data to evaluate' : 'MAE ' + result.meanAbsoluteError}
  </small>
}

