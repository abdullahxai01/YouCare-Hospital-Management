import { Injectable } from '@nestjs/common';

export interface Observation {
  input: number;
  output: number;
}

@Injectable()
export class PredictionService {
  fit(observations: Observation[]) {
    const count = observations.length;
    if (count === 0) return null;

    const meanInput = observations.reduce((sum, row) => sum + row.input, 0) / count;
    const meanOutput = observations.reduce((sum, row) => sum + row.output, 0) / count;
    let covariance = 0;
    let variance = 0;
    for (const row of observations) {
      const offset = row.input - meanInput;
      covariance += offset * (row.output - meanOutput);
      variance += offset ** 2;
    }
    const slope = variance > 0 ? covariance / variance : 0;
    const intercept = meanOutput - slope * meanInput;
    return {
      method: variance > 0 ? 'linear_regression' : 'historical_average',
      count,
      predict: (input: number) => Math.max(0, slope * input + intercept),
    };
  }
}
