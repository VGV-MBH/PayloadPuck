import * as migration_20261021_060910_initial from './20261021_060910_initial';

export const migrations = [
  {
    up: migration_20261021_060910_initial.up,
    down: migration_20261021_060910_initial.down,
    name: '20261021_060910_initial'
  },
];
