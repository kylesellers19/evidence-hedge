// ─────────────────────────────────────────────────────────────────────────────
// Claim identity (claim-unit Part B): the words I1 and I3 read. Kept apart from
// every tier and rung lexicon; nothing here changes a judgment.
// Every list PROVISIONAL — not ratified.
// ─────────────────────────────────────────────────────────────────────────────

// Function words, left out of the content-word sets I1 and I3 compare.
export const STOPWORDS = new Set(`a about above after again against all also am an and any are as at be because been before being
below between both but by can could did do does doing down during each few for from further had has have having he her here
hers him his how i if in into is it its itself just me more most my no nor not now of off on once only or other our ours out
over own same she should so some such than that the their theirs them then there these they this those through to too under
until up very was we were what when where which while who whom why will with would you your yours yet may might must shall
per via within without across among upon around however thus therefore also including include includes included one ones
new many much well even still often s t de la le et`.split(/\s+/))

// Number words, read in "six in ten" and "one in seven".
export const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, hundred: 100,
}

// Named fractions, read only before "of" ("half of", "a third of").
export const FRACTIONS = { half: 1 / 2, third: 1 / 3, quarter: 1 / 4, fourth: 1 / 4, fifth: 1 / 5, tenth: 1 / 10, 'two-thirds': 2 / 3, 'three-quarters': 3 / 4, 'three-fourths': 3 / 4 }

// Units a figure can carry, each to one canonical name. A figure with none of
// these, no percent sign, no currency and no "in ten" is not an anchor.
export const UNITS = {
  second: 'time:s', seconds: 'time:s', minute: 'time:min', minutes: 'time:min', min: 'time:min', mins: 'time:min',
  hour: 'time:h', hours: 'time:h', hr: 'time:h', hrs: 'time:h', day: 'time:d', days: 'time:d', week: 'time:wk', weeks: 'time:wk',
  month: 'time:mo', months: 'time:mo', year: 'time:yr', years: 'time:yr', decade: 'time:decade', decades: 'time:decade',
  'sq ft': 'area:sqft', 'square feet': 'area:sqft', 'square foot': 'area:sqft', sf: 'area:sqft', sqft: 'area:sqft',
  'square meters': 'area:m2', 'square metres': 'area:m2', m2: 'area:m2', 'm²': 'area:m2', acres: 'area:acre', acre: 'area:acre', hectares: 'area:ha', ha: 'area:ha',
  kwh: 'energy:kWh', mwh: 'energy:MWh', gwh: 'energy:GWh', kw: 'power:kW', mw: 'power:MW', gw: 'power:GW',
  tons: 'mass:t', tonnes: 'mass:t', ton: 'mass:t', tonne: 'mass:t', kg: 'mass:kg', tco2e: 'carbon:t', mtco2e: 'carbon:Mt',
  km: 'length:km', miles: 'length:mi', mile: 'length:mi', feet: 'length:ft', ft: 'length:ft', meters: 'length:m', metres: 'length:m',
  db: 'sound:dB', dba: 'sound:dB', 'db(a)': 'sound:dB', '°c': 'temp:C', '°f': 'temp:F', degrees: 'temp:deg',
  respondents: 'count:respondent', employees: 'count:employee', workers: 'count:worker', people: 'count:person', participants: 'count:participant',
  buildings: 'count:building', projects: 'count:project', companies: 'count:company', firms: 'count:firm', organizations: 'count:organization',
  organisations: 'count:organization', cities: 'count:city', countries: 'count:country', homes: 'count:home', units: 'count:unit',
  jobs: 'count:job', students: 'count:student', patients: 'count:patient', users: 'count:user', sites: 'count:site', offices: 'count:office',
  hospitals: 'count:hospital', schools: 'count:school', leaders: 'count:leader', executives: 'count:executive', businesses: 'count:business',
  members: 'count:member', households: 'count:household', residents: 'count:resident', customers: 'count:customer', clients: 'count:client',
}

// Words before a figure that make it a bound or an approximation, with the
// interval each gives, as a share of the figure's own unit:
// [below, above] the stated value. PROVISIONAL — not ratified.
export const QUALIFIERS = [
  { re: /\b(?:more than|over|at least|above|upwards of|in excess of|exceeding)\s*$/i, span: [0, 0.1] },
  { re: /\b(?:less than|under|below|up to|fewer than|at most)\s*$/i, span: [0.1, 0] },
  { re: /\b(?:nearly|almost|close to|just under)\s*$/i, span: [0.05, 0] },
  { re: /\b(?:about|around|roughly|approximately|some|an estimated|circa|~)\s*$/i, span: [0.03, 0.03] },
]
