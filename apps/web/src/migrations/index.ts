import * as migration_20261202_015224_initial from './20261202_015224_initial';
import * as migration_20261202_214132_totp from './20261202_214132_totp';

export const migrations = [
  {
    up: migration_20261202_015224_initial.up,
    down: migration_20261202_015224_initial.down,
    name: '20261202_015224_initial',
  },
  {
    up: migration_20261202_214132_totp.up,
    down: migration_20261202_214132_totp.down,
    name: '20261202_214132_totp'
  },
];
