import * as migration_20261101_012713_baseline from './20261101_012713_baseline';
import * as migration_20261101_013000_rate_limits from './20261101_013000_rate_limits';

export const migrations = [
  { up: migration_20261101_012713_baseline.up, down: migration_20261101_012713_baseline.down, name: '20261101_012713_baseline' },
  { up: migration_20261101_013000_rate_limits.up, down: migration_20261101_013000_rate_limits.down, name: '20261101_013000_rate_limits' },
];
