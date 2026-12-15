/**
 * BORRADOR de horarios, transcrito a mano desde el texto que publicó la diócesis (consulta del 2026-12-12).
 * Lo preparó Claude para que Eduardo lo revise en la hoja de Excel; NADA de esto se carga sin su aprobación.
 * Convenciones del mini-lenguaje: ver dsl.ts.
 *
 * Criterios aplicados (todos revisables):
 *  - "Daily Mass" sin días se escribió como lunes a viernes y se marcó con duda.
 *  - Misa de precepto: se marca sola en las misas del domingo; las de sábado por la tarde solo si el texto dice
 *    "anticipada" o "vigilia" (pre).
 *  - Si el texto no da día, hora o idioma, el dato queda vacío y la fila se marca; no se adivina.
 */

const DAILY = "El texto dice 'Daily Mass' sin días: se supuso lunes a viernes."
const FEAST = 'Días de precepto: según se anuncie'
const MIXED = 'El texto mezcla misas de varias iglesias o misiones del grupo de Pecos; confirma cuáles corresponden a esta iglesia.'

const pecos = `
M Sab 4p/bi n:"Our Lady of Guadalupe / Christ the King" r:"${MIXED}"
M Sab 6p/es n:"Santa Rosa" r:"${MIXED}"
M Dom 8:30a/en n:"St. Catherine" r:"${MIXED}"
M Dom 10a/es n:"Santa Rosa" r:"${MIXED}"
M Dom 11a/bi n:"Our Lady of Refuge" r:"${MIXED}"
M Dom 12p/en n:"Santa Rosa" r:"${MIXED}"
`

/** nombre exacto en el panel -> bloque de horarios. `null` = el texto no trae horarios. */
export const BORRADOR: Record<string, string | null> = {
  'All Saints': `
M Sab 5p/en
M Dom 8a/es,10:30a/en
O Mar 8a n:"Rezo del Santo Rosario"
C Sab 4:30p
`,
  'Blessed Sacrament': `
M Sab 5p pre n:"Misa de anticipación" r:"El texto no dice el idioma de la misa del sábado."
M Dom 8a/es,10a/en,12p/en,2p/es
A Vie 5p-8p n:"Hora santa todos los viernes"
A Vie 5p-6p f=U n:"Último viernes del mes; seguida de Misa de unción (bilingüe)" r:"Falta la hora de la Misa de unción."
M Lun,Mie,Vie 8:15a/en
M Mar,Jue 8:15a/es
M Sab - f=1 L=bi n:"Primer sábado del mes" r:"El texto solo dice 'primer sábado del mes, bilingüe' sin hora ni tipo de actividad."
C Sab 2p-4p
A Sab 2p-4p
`,
  'Christ the King Mission - Balmorhea': null,
  'Christ the Savior': `
M Sab 5p/en
M Dom 8a/en,9:30a/es,11a/en
M Mar 5p/es
M Mie 5p/en
M Jue 5p/es
M Vie 5p/en
C Mar-Vie 4:30p-4:50p cita n:"Llamar a la oficina para cita" r:"¿Solo con cita, o el horario es fijo y la cita es adicional?"
A Jue 2:30p f=2
A Vie 2:30p f=1
`,
  'Corpus Christi': `
M Lun-Vie 8a/es
M Sab 6p/es
M Dom 8a/es,10a/en,12p/es,2p/es
C Mie,Sab 4p-5:30p
`,
  'Cristo Rey': `
M Lun-Vie 7:30a/es
A Jue 5p n:"Hora santa (en español)"
C Sab 4p
M Sab 5p/es
M Dom 8a/es,10a/en,12p/bi
`,
  'El Buen Pastor Mission': `
M Sab 5:30p/bi
M Dom 8:30a/es,10:30a/en,12:30p/es
M Mar,Mie 10a/es
M Jue 6p/es n:"Seguida de la 'expulsión de la Eucaristía'" r:"El texto dice 'Expulsion of the Eucharist'. ¿Será 'Exposición del Santísimo'?"
M Vie 10a/es
C Sab 4p
C Mar 9:30a
C Jue 5:30p
`,
  'Guardian Angel': `
M Sab 5p/es
M Dom 8a/es,10a/en,12p/es
M Mar-Vie 6p/es
M - - n:"${FEAST}"
A Jue 5p
C Sab 4p-4:50p
`,
  'Holy Family': `
M Sab 5:15p/en pre n:"Misa anticipada"
M Dom 10:30a/es
C Sab 4:45p n:"30 minutos antes de la misa de las 5:15 p. m." r:"Hora calculada a partir de '30 minutos antes de la misa de 5:15'."
A Vie 3p f=1 n:"Adoración eucarística"
`,
  'Holy Spirit': `
M Lun-Vie 8a/bi r:"Dice misa diaria de lunes a viernes a las 8:00 y también 'Tues. Liturgy 8:00am'. ¿El martes es liturgia en lugar de misa?"
O Mar 8a n:"Liturgia"
M Sab 4:30p/bi
M Dom 8a/en,12p/en,10a/es,2p/es
C Sab 2:30p-4p cita
`,
  'Immaculate Conception': `
# Todas las misas son en latín
M Dom 8a,10a,12p L=la
M Lun 7a,12:05p L=la
M Mar,Mie 7a L=la
M Jue 12:05p,6:30p L=la
A Jue - n:"Hora santa después de la misa de las 6:30 p. m." r:"Falta la hora de la hora santa."
M Vie 12:05p,6:30p L=la
A Vie - f=1 n:"Exposición del Santísimo después de la misa de la tarde" r:"Falta la hora de la exposición."
M Sab 7:30a,9a L=la
`,
  'Immaculate Heart of Mary': `
M Sab 12p r:"El texto no dice el idioma."
M Dom 9a,1p r:"El texto no dice el idioma."
M Mar 6p r:"El texto no dice el idioma."
`,
  'La Purisima - Socorro Mission': `
O Lun 8a n:"Liturgia de la Palabra con Comunión (en español)"
M Mar-Vie 8a/es
M Sab 12p f=1 n:"Misa del primer sábado del mes" r:"El texto no dice el idioma."
M Sab 5p/es
M Dom 8a/es,12p/es,10a/en
C Sab 4p-4:30p
`,
  'Little Flower': `
M Sab 6p/es
M Dom 8a/es,12p/es,10a/en
M Mar-Vie 9a r:"El texto no dice el idioma."
M - - n:"${FEAST}"
C Sab 5p cita
`,
  'Most Holy Trinity': `
C Jue 6p cita
M Mar,Jue 5:30p
M Mie,Vie 8a
M Sab 5p
M Dom 8a,10a,12p L=es r:"Dice '8am, 10am, 12pm Spanish'. ¿Las tres misas son en español?"
`,
  'Our Lady of Assumption': `
M Sab 4:15p/en pre n:"Misa de vigilia"
M Dom 8a/en,10a/es
M Mar,Jue 7a/es
M Mie,Vie 7a/en
C - - cita n:"Después de la misa o con cita previa"
`,
  'Our Lady of Fatima - Van Horn': `
M Sab 5:30p/en
M Dom 9a/es
`,
  'Our Lady of Guadalape Shrine - Saragosa': null,
  'Our Lady of Guadalupe': `
M Lun-Vie 7a,6p L=es
M Sab 7a/es
M Sab 6p/es pre n:"Misa anticipada del domingo"
M Dom 6:30a,8a,11a,12:30p L=es
M Dom 9:30a/bi r:"El texto dice 'Bilingual: English: 9:30am'. ¿La misa es en inglés o bilingüe?"
A Jue 7p n:"Hora santa"
O Mar - n:"Pan de San Antonio, después de la misa de las 6:00 p. m." r:"Sin hora propia: sigue a la misa de las 6:00 p. m."
O Lun-Sab 6:30a n:"Rezo de Laudes"
`,
  'Our Lady of Guadalupe - Fabens': `
M Sab 6p/bi
M Dom 8a/bi n:"Según el texto, junto a 'Santa Rita Mission'" r:"El texto original está desordenado ('SANTA RITA MISSION | SUNDAY | 8am Bilingual'). ¿Esta misa es en la Misión Santa Rita?"
M Dom 10a r:"Texto confuso ('SUNDAY | 10 AM | 10am/12pm Bilingual'): no queda claro el idioma ni si hay misa a las 12 p. m."
M Dom 12p/bi r:"Texto confuso ('10am/12pm Bilingual'): confirmar si existe esta misa."
`,
  'Our Lady of Miracles Mission Sierra Blanca': `
M Dom 10:30a/bi
M - - n:"${FEAST}"
`,
  'Our Lady of Mt. Carmel - Ysleta Mission': `
O - - n:"Todas las misas se celebran por ahora en la iglesia principal"
C Sab 3:45p-4:45p n:"En la misión"
M Sab 5p/en
M Dom 7a,11a L=es
M Dom 9a,1p L=en
M Lun-Vie 7a/es n:"Durante la semana" r:"El texto dice 'During the Week' sin días: se supuso lunes a viernes."
`,
  'Our Lady of Peace - Alpine': `
M Sab 6p/en
M Dom 8a/es,10a/en,12p/en
C Jue 6p-6:30p
C Sab 4p-4:30p
`,
  'Our Lady of Peace Mission - Candelaria': null,
  'Our Lady of Refuge Mission - Barstow': null,
  'Our Lady of Sorrows': `
M Lun-Vie 12p,6:30p r:"${DAILY}"
M Dom 6:30a,8:30a,10:30a,12:30p,6:30p L=es
M Sab 5p/en r:"El texto dice 'English Mass Sunday: Saturday at 5:00pm'. Confirmar si es una misa de anticipación."
C Lun-Vie 11:30a-12p
C Mar-Vie 5:30p-6:30p
`,
  'Our Lady of the Light': `
M Dom 10a/en
M Dom 12p/es
M Mar,Mie,Vie 8a/es n:"En Delta"
M Jue 5p/es n:"Misa y hora santa"
A Jue - n:"Hora santa después de la misa de las 5:00 p. m." r:"Falta la hora de la hora santa."
A Vie - f=1 n:"Hora santa después de la misa de las 8:00 a. m." r:"Falta la hora de la hora santa."
C Sab 4p cita n:"En Delta; contactar a la parroquia para citas"
`,
  'Our Lady of the Valley': `
M Lun,Mie,Vie 8:30a/en
M Mar,Jue 8:30a/es
M Sab 5p/en
M Dom 7a,11a L=es
M Dom 9a,1p L=en
C Sab 3p-4:30p
`,
  'Queen of Peace': `
M Sab 5p r:"El texto no dice el idioma."
M Dom 9a,1p L=en
M Dom 11a/es
M - 8:30a,12p,7p n:"Días de precepto"
M Lun-Vie 8:30a r:"El texto dice 'Weekdays' sin más; se escribió lunes a viernes."
C Sab 3:30p-4:30p cita
`,
  'Sacred Heart Mission - Ruidosa': null,
  'Sacred Heart Mission - Shafter': null,
  'Sacred Heart Mission - Valentine': `
M Dom 12:30p n:"Misión atendida por St. Mary - Marfa" r:"El texto no dice el idioma. St. Mary - Marfa la lista como bilingüe."
`,
  'Sacred Heart Parish': `
# Todas las misas son en español
M Lun-Sab 8a L=es
M Mar-Vie 5p L=es
M Sab 5p/es pre n:"Misa de vigilia" r:"El texto tiene '**' sin explicación."
M Dom 8a/es,12p/es,10a/bi r:"Dice 'All Masses in Spanish' pero la de las 10 a. m. dice 'Bilingual'."
C Lun-Sab 7:30a-8a
C Sab 4p-5p
C Dom 9:30a-10a
C Dom 11:30a-12p
A Vie - f=1 n:"Exposición del Santísimo después de la misa de la mañana" r:"Falta la hora de la exposición."
`,
  'San Antonio de Padua': `
M Sab 4:15p/es
M Dom 8:30a/en,10a/es,12p/en
M Lun,Mie,Jue,Vie 8:15a/es
A Jue 6p-7p n:"Hora santa"
C Sab 2:30p-3:30p
`,
  'San Elceario - San Elizario Mission': `
M Mar-Vie 8:30a
M Sab 5p/es
M Dom 8a,10a,12p L=es r:"El texto dice '8am10am/12pm (Spanish)': se interpretó 8, 10 y 12 en español."
M Dom 1:30p/en
C Jue 5p
`,
  'San Felipe de Jesus - Socorro': `
M Sab 5p/es
M Dom 8a/es,10a/en,12p/es
`,
  'San Isidro Mission - Dell City': null,
  'San Jose Mission - Redford': null,
  'San Juan Bautista': `
M Lun-Vie 8a
M Dom 8a,12:30p L=es
A Jue 6p n:"Hora santa"
C Jue 5p-6p
A Vie 9a-12p f=1 n:"Exposición del Santísimo"
`,
  'San Juan Diego': `
M Dom 8a,12p,6p r:"Dice '8AM, 10AM Spanish, 12PM, 6PM'. ¿Solo la de las 10 a. m. es en español?"
M Dom 10a/es
M Mar 6:15p r:"El texto no dice el idioma."
`,
  'San Judas Tadeo': `
M Lun-Vie 6:30p
M Sab 4p/es,6p/en
M Dom 7:30a/es,10:30a/en,12:30p/es,2:30p/es,6p/es
C Mar-Vie 5p-6p cita
`,
  'San Lorenzo - Clint': `
M Sab 5p/en
M Dom 8a,12p,1:30p L=es
M Dom 10a/en
M Mar-Vie 8a
`,
  'San Pedro de Jesus Maldonado': `
M Sab 4p/en,6p/es
M Dom 8a/es,12p/es,10a/en
M Lun,Jue 6p
O Mar 6p n:"Liturgia de la Palabra"
M Mie,Vie 8:30a
C Jue 5p-6p
`,
  'Santa Rosa de Lima - Pecos': pecos,
  'Santa Teresa de Jesus - Presidio': `
M Mar-Sab 6p
M Dom 10a/en,12p/es
M Dom 8a f=1 n:"San Jose Mission, Redford"
M Dom 2p f=3 n:"Sacred Heart Mission, Shafter"
M Dom 3p f=4 n:"Our Lady of Peace Mission, Candelaria"
C Jue 5p r:"En el texto, 'Confessions: Thursdays 5 p.m.' aparece pegado al aviso de la misión de Candelaria."
`,
  'Santo Niño de Atocha': `
M Sab 6p/en
M Dom 10a,12p L=es
M Dom 6p/en
M Lun-Vie 8a/es r:"${DAILY}"
C Sab 5p-6p cita
`,
  'St. Catherine - Pecos': pecos,
  'St. Emily Mission - Toyah': null,
  'St. Frances Xavier': `
M Lun-Sab 8a/es
M Sab 5:30p/es pre n:"Misa de anticipación"
M Dom 8a,12p L=es
M Dom 10a/en
C Sab 4p-5p
C - - cita n:"Entre semana, con cita"
`,
  'St. Frances Xavier Cabrini': `
M Sab 5p/en
M Dom 7:30a,11:30a L=es
M Dom 9:30a,1:30p L=en
`,
  'St. Francis of Assisi': `
# Todas las misas son en español
M Lun-Sab 7a/es n:"En la misión"
M Lun-Vie 6p/es n:"En la iglesia"
M Sab 6p/es
M Dom 9a,11a,1p,6p L=es
C Mar 4:30p n:"En la capilla"
C Sab 4:30p n:"En la capilla"
A Jue 7a-5:30p n:"Adoración del Santísimo"
`,
  'St. Gertrude Mission': null,
  'St. Ignatius': `
# Todas las misas son en español
M Sab 6:30p/es
M Dom 7a,9a,10:30a,12p,6:30p L=es
M Lun-Vie 7a,6:30p L=es r:"${DAILY}"
`,
  'St. John Paul II': `
M Sab 5p/es
M Dom 9a/es,11a/en
M Mar,Mie,Vie 8a/es
C Sab 4p-5p
`,
  'St. John the Apostle and Evangelist - Monahans': `
M Sab 5p/en
M Dom 9a/es,11:30a/en,5p/en
M Dom 1:15p n:"Grandfalls Mission"
M Lun,Mar,Jue,Vie 5:15p
M Mie 5:15p/es r:"El texto dice 'Mon – Fri 5:15 p.m.' y aparte 'Wed. [Spanish] 5:15 p.m.': se interpretó miércoles en español."
M - - n:"${FEAST}"
C Sab 3p cita n:"Llamar a la oficina para cita"
`,
  'St. Joseph': `
M Sab 5p
M Dom 8:15a,10a,12p L=es r:"Solo dice '(Spanish)' al final del domingo. ¿Las tres misas son en español?"
M Mar 5:30p
M Mie 8:30a n:"Misa escolar"
M Vie 8:30a
A Vie 5:30p-6:30p f=1 n:"Primer viernes de cada mes"
C Sab 3:45p-4:45p cita
O Mar 5:15p-5:30p n:"Novena a San Judas"
`,
  'St. Joseph - Kermit': null,
  'St. Joseph Mission - Ft. Davis': null,
  'St. Luke': `
C Sab 3p-4p
M Sab 4:30p/en
M Dom 9a,11a,4p L=en
M Dom 1p/es
M Lun-Vie 7:30a
`,
  'St. Mark': `
M Lun,Mar,Jue 8:30a/es
M Mie,Vie 8:30a/en
M Sab 5p/en,6:30p/es
M Dom 7:30a/en,9a/es,11a/en,1p/es,3p/es,5p/es
C Sab 4p-5p
`,
  'St. Mary - Marfa': `
M Sab 5p
M Dom 8a/es,10a/en
M Dom 12:30p/bi n:"Sacred Heart Mission, Valentine"
`,
  'St. Mary Mission - Marathon': null,
  'St. Matthew': `
M Sab 4:30p/en pre n:"Misa de vigilia"
M Dom 8a,10a L=en
M Dom 12p/es
M Lun-Vie 9a
C Sab 2p-3p
`,
  'St. Patrick - Canutillo': `
M Mar,Jue 9a
M Sab 5p/es
M Dom 8a/es,11a/en
`,
  'St. Patrick Cathedral': `
C Sab 3:30p
M Sab 5:15p/en
M Dom 7a,11a L=en
M Dom 9a,1p L=es
M Lun-Vie 7a,12:10p r:"${DAILY}"
`,
  'St. Paul the Apostle': `
M Mar-Vie 8a/es
M Sab 5p/en
M Dom 8a/es,10a/en,12p/es
C Sab 4p
`,
  'St. Pius X': `
M Lun-Vie 7a
M Sab 5:30p pre
M Dom 7a,9a,1p L=en
M Dom 11a/es
C Sab 4p
`,
  'St. Raphael': `
M Sab 4p/en
M Sab 5:30p/ot f=1 n:"Misa en filipino"
M Dom 7:30a,9:30a,11:30a,1:30p L=es r:"Solo dice '(Spanish)' al final de las misas del domingo; confirmar si aplica a todas."
M Dom 5p n:"Misa de jóvenes"
M Lun-Vie 7a/en r:"${DAILY}"
C - 2p-3p r:"El texto dice 'Confession: 2:00pm - 3:00pm' sin día."
`,
  'St. Stephen Deacon and Martyr': `
O Lun 6:30a/bi n:"Liturgia de la Palabra"
M Mar-Vie 6:30a/bi
M Sab 5p/en
M Dom 7a,10:30a,12:30p L=en
M Dom 8:30a/es
C Sab 4p-4:45p
`,
  'St. Thomas - Kermit': `
M Mar-Vie 12p n:"En la capilla de St. Thomas"
M Sab 5p/en n:"En la iglesia de St. Joseph" r:"El texto dice 'Saturday: 4.00 p.m - Confession: 5.00 p.m - Mass (English)'. Se interpretó confesión 4:00 y misa 5:00; confirmar."
C Sab 4p n:"En la iglesia de St. Joseph" r:"Ver nota de la misa del sábado."
M Dom 9a/es,11a/en n:"En la iglesia de St. Joseph"
`,
  'St. Thomas Aquinas': `
M Lun-Vie 5:30p r:"${DAILY}"
M Sab 4p r:"El texto no dice el idioma."
M Dom 8:30a,12p L=en
M Dom 10a/es
C Mie 6p
`,
  'Sts. Peter and Paul': `
M Sab 5p/es pre n:"Misa anticipada"
M Dom 8a,12p,5p L=es
M Dom 10a/en
M Lun-Jue 9a
M Vie 10a
C Mie 5p
`,
}

/** Notas para las iglesias sin horarios (aparecen en la hoja "Sin horarios"). */
export const SIN_HORARIOS_NOTA: Record<string, string> = {
  'Christ the King Mission - Balmorhea': 'La diócesis no publica horarios; ver la parroquia que la atiende.',
  'Our Lady of Guadalape Shrine - Saragosa': 'Santuario atendido desde Pecos; la diócesis no publica horarios.',
  'Our Lady of Peace Mission - Candelaria': 'Misión atendida desde Presidio. St. Teresa de Jesus - Presidio indica misa el 4.º domingo del mes a las 3:00 p. m.',
  'Our Lady of Refuge Mission - Barstow': 'La diócesis no publica horarios; el texto de Pecos menciona una misa dominical a las 11:00 a. m. de "Our Lady of Refuge".',
  'Sacred Heart Mission - Ruidosa': 'La diócesis no publica horarios; ver la parroquia que la atiende.',
  'Sacred Heart Mission - Shafter': 'Misión atendida desde Presidio. Santa Teresa de Jesús - Presidio indica misa el 3.er domingo del mes a las 2:00 p. m.',
  'San Isidro Mission - Dell City': 'La diócesis no publica horarios; ver la parroquia que la atiende.',
  'San Jose Mission - Redford': 'Misión atendida desde Presidio. Santa Teresa de Jesús - Presidio indica misa el 1.er domingo del mes a las 8:00 a. m.',
  'St. Emily Mission - Toyah': 'La diócesis no publica horarios; ver la parroquia que la atiende.',
  'St. Gertrude Mission': 'Atendida por St. John the Apostle (Monahans); el texto no da horarios.',
  'St. Joseph - Kermit': 'Ver St. Thomas - Kermit: sus misas del fin de semana son en la iglesia de St. Joseph.',
  'St. Joseph Mission - Ft. Davis': 'Atendida por Our Lady of Peace (Alpine); el texto no da horarios.',
  'St. Mary Mission - Marathon': 'La diócesis no publica horarios; ver la parroquia que la atiende.',
}
