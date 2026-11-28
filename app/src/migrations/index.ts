import * as migration_20261101_012713_baseline from './20261101_012713_baseline';
import * as migration_20261101_013000_rate_limits from './20261101_013000_rate_limits';
import * as migration_20261101_013335_member_deletion from './20261101_013335_member_deletion';
import * as migration_20261101_014000_search from './20261101_014000_search';
import * as migration_20261101_015020_shared_credit from './20261101_015020_shared_credit';
import * as migration_20261101_020514_built_on_for_against from './20261101_020514_built_on_for_against';
import * as migration_20261101_021538_research_import from './20261101_021538_research_import';
import * as migration_20261101_022634_fact_confirmation from './20261101_022634_fact_confirmation';
import * as migration_20261101_022700_data_fixes from './20261101_022700_data_fixes';
import * as migration_20261101_033000_reviewer_and_names from './20261101_033000_reviewer_and_names';
import * as migration_20261101_081324_score_evidence from './20261101_081324_score_evidence';
import * as migration_20261101_091419_method_version_fields from './20261101_091419_method_version_fields';
import * as migration_20261101_092641_source_checks from './20261101_092641_source_checks';
import * as migration_20261101_092722_owid_charts from './20261101_092722_owid_charts';
import * as migration_20261102_153124_fact_corrections from './20261102_153124_fact_corrections';
import * as migration_20261106_125522_fact_correction_dealt_at from './20261106_125522_fact_correction_dealt_at';
import * as migration_20261128_153200_search_embeddings from './20261128_153200_search_embeddings';
import * as migration_20261128_180000_submission_checks from './20261128_180000_submission_checks';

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
    name: '20261101_021538_research_import',
  },
  {
    up: migration_20261101_022634_fact_confirmation.up,
    down: migration_20261101_022634_fact_confirmation.down,
    name: '20261101_022634_fact_confirmation',
  },
  {
    up: migration_20261101_022700_data_fixes.up,
    down: migration_20261101_022700_data_fixes.down,
    name: '20261101_022700_data_fixes',
  },
  {
    up: migration_20261101_033000_reviewer_and_names.up,
    down: migration_20261101_033000_reviewer_and_names.down,
    name: '20261101_033000_reviewer_and_names',
  },
  {
    up: migration_20261101_081324_score_evidence.up,
    down: migration_20261101_081324_score_evidence.down,
    name: '20261101_081324_score_evidence',
  },
  {
    up: migration_20261101_091419_method_version_fields.up,
    down: migration_20261101_091419_method_version_fields.down,
    name: '20261101_091419_method_version_fields',
  },
  {
    up: migration_20261101_092641_source_checks.up,
    down: migration_20261101_092641_source_checks.down,
    name: '20261101_092641_source_checks',
  },
  {
    up: migration_20261101_092722_owid_charts.up,
    down: migration_20261101_092722_owid_charts.down,
    name: '20261101_092722_owid_charts',
  },
  {
    up: migration_20261102_153124_fact_corrections.up,
    down: migration_20261102_153124_fact_corrections.down,
    name: '20261102_153124_fact_corrections'
  },
  {
    up: migration_20261106_125522_fact_correction_dealt_at.up,
    down: migration_20261106_125522_fact_correction_dealt_at.down,
    name: '20261106_125522_fact_correction_dealt_at'
  },
  {
    up: migration_20261128_153200_search_embeddings.up,
    down: migration_20261128_153200_search_embeddings.down,
    name: '20261128_153200_search_embeddings',
  },
  {
    up: migration_20261128_180000_submission_checks.up,
    down: migration_20261128_180000_submission_checks.down,
    name: '20261128_180000_submission_checks',
  },
];
