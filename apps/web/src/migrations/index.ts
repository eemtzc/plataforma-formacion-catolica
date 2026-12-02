import * as migration_20261202_015224_initial from './20261202_015224_initial';

export const migrations = [
  {
    up: migration_20261202_015224_initial.up,
    down: migration_20261202_015224_initial.down,
    name: '20261202_015224_initial'
  },
];
