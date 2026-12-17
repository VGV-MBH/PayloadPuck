import * as migration_20261021_112548_initial_v2 from './20261021_112548_initial_v2';

export const migrations = [
  {
    up: migration_20261021_112548_initial_v2.up,
    down: migration_20261021_112548_initial_v2.down,
    name: '20261021_112548_initial_v2'
  },
];
