import * as migration_20261021_122246_initial_v3 from './20261021_122246_initial_v3';
import * as migration_20261021_140702_add_custom_layouts from './20261021_140702_add_custom_layouts';

export const migrations = [
  {
    up: migration_20261021_122246_initial_v3.up,
    down: migration_20261021_122246_initial_v3.down,
    name: '20261021_122246_initial_v3',
  },
  {
    up: migration_20261021_140702_add_custom_layouts.up,
    down: migration_20261021_140702_add_custom_layouts.down,
    name: '20261021_140702_add_custom_layouts'
  },
];
