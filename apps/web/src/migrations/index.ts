import * as migration_20261202_015224_initial from './20261202_015224_initial';
import * as migration_20261202_214132_totp from './20261202_214132_totp';
import * as migration_20261207_145815_solo_espanol from './20261207_145815_solo_espanol';
import * as migration_20261207_151415_imagen_articulo from './20261207_151415_imagen_articulo';
import * as migration_20261207_151838_slug_auto from './20261207_151838_slug_auto';
import * as migration_20261207_153705_cic_enlace from './20261207_153705_cic_enlace';
import * as migration_20261207_162827_libros_biblia from './20261207_162827_libros_biblia';
import * as migration_20261215_170508_anuncios from './20261215_170508_anuncios';
import * as migration_20261215_174843_iglesias from './20261215_174843_iglesias';
import * as migration_20261215_175508_horarios_estructurados from './20261215_175508_horarios_estructurados';
import * as migration_20261216_143203_oraciones from './20261216_143203_oraciones';
import * as migration_20261216_153913_foto_oracion from './20261216_153913_foto_oracion';
import * as migration_20261216_161949_hora_santa from './20261216_161949_hora_santa';
import * as migration_20261230_015817_celebraciones from './20261230_015817_celebraciones';
import * as migration_20261230_024210_dispensa_precepto from './20261230_024210_dispensa_precepto';
import * as migration_20261230_071129_glosario from './20261230_071129_glosario';

export const migrations = [
  {
    up: migration_20261202_015224_initial.up,
    down: migration_20261202_015224_initial.down,
    name: '20261202_015224_initial',
  },
  {
    up: migration_20261202_214132_totp.up,
    down: migration_20261202_214132_totp.down,
    name: '20261202_214132_totp',
  },
  {
    up: migration_20261207_145815_solo_espanol.up,
    down: migration_20261207_145815_solo_espanol.down,
    name: '20261207_145815_solo_espanol',
  },
  {
    up: migration_20261207_151415_imagen_articulo.up,
    down: migration_20261207_151415_imagen_articulo.down,
    name: '20261207_151415_imagen_articulo',
  },
  {
    up: migration_20261207_151838_slug_auto.up,
    down: migration_20261207_151838_slug_auto.down,
    name: '20261207_151838_slug_auto',
  },
  {
    up: migration_20261207_153705_cic_enlace.up,
    down: migration_20261207_153705_cic_enlace.down,
    name: '20261207_153705_cic_enlace',
  },
  {
    up: migration_20261207_162827_libros_biblia.up,
    down: migration_20261207_162827_libros_biblia.down,
    name: '20261207_162827_libros_biblia',
  },
  {
    up: migration_20261215_170508_anuncios.up,
    down: migration_20261215_170508_anuncios.down,
    name: '20261215_170508_anuncios',
  },
  {
    up: migration_20261215_174843_iglesias.up,
    down: migration_20261215_174843_iglesias.down,
    name: '20261215_174843_iglesias',
  },
  {
    up: migration_20261215_175508_horarios_estructurados.up,
    down: migration_20261215_175508_horarios_estructurados.down,
    name: '20261215_175508_horarios_estructurados',
  },
  {
    up: migration_20261216_143203_oraciones.up,
    down: migration_20261216_143203_oraciones.down,
    name: '20261216_143203_oraciones',
  },
  {
    up: migration_20261216_153913_foto_oracion.up,
    down: migration_20261216_153913_foto_oracion.down,
    name: '20261216_153913_foto_oracion',
  },
  {
    up: migration_20261216_161949_hora_santa.up,
    down: migration_20261216_161949_hora_santa.down,
    name: '20261216_161949_hora_santa',
  },
  {
    up: migration_20261230_015817_celebraciones.up,
    down: migration_20261230_015817_celebraciones.down,
    name: '20261230_015817_celebraciones',
  },
  {
    up: migration_20261230_024210_dispensa_precepto.up,
    down: migration_20261230_024210_dispensa_precepto.down,
    name: '20261230_024210_dispensa_precepto',
  },
  {
    up: migration_20261230_071129_glosario.up,
    down: migration_20261230_071129_glosario.down,
    name: '20261230_071129_glosario'
  },
];
