import * as migration_20261101_012713_baseline from './20261101_012713_baseline';
import * as migration_20261101_013000_rate_limits from './20261101_013000_rate_limits';
import * as migration_20261101_013335_member_deletion from './20261101_013335_member_deletion';
import * as migration_20261101_014000_search from './20261101_014000_search';
import * as migration_20261101_015020_shared_credit from './20261101_015020_shared_credit';
import * as migration_20261101_020514_built_on_for_against from './20261101_020514_built_on_for_against';
import * as migration_20261101_021538_research_import from './20261101_021538_research_import';

export const migrations = [
  {
    up: migration_20261101_012713_baseline.up,
    down: migration_20261101_012713_baseline.down,
    name: '20261101_012713_baseline',
  },
  {
    up: migration_20261101_013000_rate_limits.up,
    down: migration_20261101_013000_rate_limits.down,
    name: '20261101_013000_rate_limits',
  },
  {
    up: migration_20261101_013335_member_deletion.up,
    down: migration_20261101_013335_member_deletion.down,
    name: '20261101_013335_member_deletion',
  },
  {
    up: migration_20261101_014000_search.up,
    down: migration_20261101_014000_search.down,
    name: '20261101_014000_search',
  },
  {
    up: migration_20261101_015020_shared_credit.up,
    down: migration_20261101_015020_shared_credit.down,
    name: '20261101_015020_shared_credit',
  },
  {
    up: migration_20261101_020514_built_on_for_against.up,
    down: migration_20261101_020514_built_on_for_against.down,
    name: '20261101_020514_built_on_for_against',
  },
  {
    up: migration_20261101_021538_research_import.up,
    down: migration_20261101_021538_research_import.down,
    name: '20261101_021538_research_import'
  },
];
