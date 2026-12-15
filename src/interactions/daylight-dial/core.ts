import { bindDrag, createListbox, css, definePrimitive } from "@ui-sdk/core"
import { motion } from "../engine"

// City centres from Natural Earth populated places and IANA zone.tab (public domain).
// A shared time zone does not imply shared daylight. Use each location's own coordinates.
type LocationRow = [id: string, name: string, zone: string, lat: number, lon: number, country: string, aliases?: string]
const locations: Record<string, LocationRow[]> = {
  "Africa": [
    ["ACC", "Accra", "Africa/Accra", 5.55, -0.22, "Ghana"],
    ["ADD", "Addis Ababa", "Africa/Addis_Ababa", 9.04, 38.7, "Ethiopia"],
    ["ALG", "Algiers", "Africa/Algiers", 36.77, 3.05, "Algeria"],
    ["CAI", "Cairo", "Africa/Cairo", 30.05, 31.25, "Egypt"],
    ["CPT", "Cape Town", "Africa/Johannesburg", -33.92, 18.43, "South Africa"],
    ["CAS", "Casablanca", "Africa/Casablanca", 33.6, -7.62, "Morocco"],
    ["DKR", "Dakar", "Africa/Dakar", 14.72, -17.48, "Senegal"],
    ["DAR", "Dar es Salaam", "Africa/Dar_es_Salaam", -6.8, 39.27, "Tanzania"],
    ["JNB", "Johannesburg", "Africa/Johannesburg", -26.17, 28.03, "South Africa"],
    ["KGL", "Kigali", "Africa/Kigali", -1.95, 30.06, "Rwanda"],
    ["FIH", "Kinshasa", "Africa/Kinshasa", -4.33, 15.31, "DR Congo"],
    ["LOS", "Lagos", "Africa/Lagos", 6.45, 3.39, "Nigeria"],
    ["NBO", "Nairobi", "Africa/Nairobi", -1.28, 36.81, "Kenya"],
    ["MRU", "Port Louis", "Indian/Mauritius", -20.17, 57.5, "Mauritius"],
    ["RAI", "Praia", "Atlantic/Cape_Verde", 14.92, -23.52, "Cabo Verde", "Cape Verde"],
    ["TUN", "Tunis", "Africa/Tunis", 36.8, 10.18, "Tunisia"],
  ],
  "Asia": [
    ["AUH", "Abu Dhabi", "Asia/Dubai", 24.47, 54.37, "United Arab Emirates", "uae"],
    ["ALA", "Almaty", "Asia/Almaty", 43.33, 76.91, "Kazakhstan"],
    ["AMM", "Amman", "Asia/Amman", 31.95, 35.93, "Jordan"],
    ["BGW", "Baghdad", "Asia/Baghdad", 33.34, 44.39, "Iraq"],
    ["BAK", "Baku", "Asia/Baku", 40.4, 49.86, "Azerbaijan"],
    ["BKK", "Bangkok", "Asia/Bangkok", 13.75, 100.51, "Thailand"],
    ["BJS", "Beijing", "Asia/Shanghai", 39.93, 116.39, "China"],
    ["BEY", "Beirut", "Asia/Beirut", 33.87, 35.51, "Lebanon"],
    ["BLR", "Bengaluru", "Asia/Kolkata", 12.97, 77.56, "India", "Bangalore"],
    ["MAA", "Chennai", "Asia/Kolkata", 13.09, 80.28, "India", "Madras"],
    ["CMB", "Colombo", "Asia/Colombo", 6.93, 79.86, "Sri Lanka"],
    ["DEL", "Delhi", "Asia/Kolkata", 28.67, 77.23, "India", "New Delhi"],
    ["DAC", "Dhaka", "Asia/Dhaka", 23.73, 90.41, "Bangladesh"],
    ["DOH", "Doha", "Asia/Qatar", 25.29, 51.53, "Qatar"],
    ["DXB", "Dubai", "Asia/Dubai", 25.23, 55.28, "United Arab Emirates", "uae"],
    ["HAN", "Hanoi", "Asia/Ho_Chi_Minh", 21.04, 105.85, "Vietnam"],
    ["SGN", "Ho Chi Minh City", "Asia/Ho_Chi_Minh", 10.78, 106.69, "Vietnam", "Saigon"],
    ["HKG", "Hong Kong", "Asia/Hong_Kong", 22.31, 114.18, "Hong Kong"],
    ["HYD", "Hyderabad", "Asia/Kolkata", 17.4, 78.48, "India"],
    ["ISB", "Islamabad", "Asia/Karachi", 33.7, 73.16, "Pakistan"],
    ["JKT", "Jakarta", "Asia/Jakarta", -6.17, 106.83, "Indonesia"],
    ["KBL", "Kabul", "Asia/Kabul", 34.52, 69.18, "Afghanistan"],
    ["KHI", "Karachi", "Asia/Karachi", 24.87, 66.99, "Pakistan"],
    ["KTM", "Kathmandu", "Asia/Kathmandu", 27.72, 85.31, "Nepal", "Katmandu"],
    ["CCU", "Kolkata", "Asia/Kolkata", 22.5, 88.32, "India", "Calcutta"],
    ["KUL", "Kuala Lumpur", "Asia/Kuala_Lumpur", 3.17, 101.7, "Malaysia"],
    ["LHE", "Lahore", "Asia/Karachi", 31.56, 74.35, "Pakistan"],
    ["MLE", "Malé", "Indian/Maldives", 4.17, 73.5, "Maldives"],
    ["MNL", "Manila", "Asia/Manila", 14.61, 120.98, "Philippines"],
    ["BOM", "Mumbai", "Asia/Kolkata", 19.08, 72.88, "India", "Bombay"],
    ["MCT", "Muscat", "Asia/Muscat", 23.61, 58.59, "Oman"],
    ["OSA", "Osaka", "Asia/Tokyo", 34.75, 135.46, "Japan"],
    ["PKC", "Petropavlovsk-Kamchatsky", "Asia/Kamchatka", 53.02, 158.65, "Russia", "Kamchatka"],
    ["PNQ", "Pune", "Asia/Kolkata", 18.53, 73.85, "India"],
    ["RUH", "Riyadh", "Asia/Riyadh", 24.64, 46.77, "Saudi Arabia"],
    ["SEL", "Seoul", "Asia/Seoul", 37.57, 127.0, "South Korea"],
    ["SHA", "Shanghai", "Asia/Shanghai", 31.22, 121.43, "China"],
    ["SZX", "Shenzhen", "Asia/Shanghai", 22.55, 114.12, "China"],
    ["SIN", "Singapore", "Asia/Singapore", 1.29, 103.85, "Singapore"],
    ["TPE", "Taipei", "Asia/Taipei", 25.04, 121.57, "Taiwan"],
    ["TAS", "Tashkent", "Asia/Tashkent", 41.31, 69.29, "Uzbekistan"],
    ["TBS", "Tbilisi", "Asia/Tbilisi", 41.73, 44.79, "Georgia"],
    ["THR", "Tehran", "Asia/Tehran", 35.67, 51.42, "Iran"],
    ["TLV", "Tel Aviv", "Asia/Jerusalem", 32.08, 34.77, "Israel"],
    ["TYO", "Tokyo", "Asia/Tokyo", 35.68, 139.69, "Japan"],
    ["ULN", "Ulaanbaatar", "Asia/Ulaanbaatar", 47.92, 106.91, "Mongolia"],
    ["VVO", "Vladivostok", "Asia/Vladivostok", 43.13, 131.91, "Russia"],
    ["RGN", "Yangon", "Asia/Yangon", 16.79, 96.16, "Myanmar", "Rangoon"],
  ],
  "Europe": [
    ["AMS", "Amsterdam", "Europe/Amsterdam", 52.35, 4.91, "Netherlands"],
    ["ATH", "Athens", "Europe/Athens", 37.99, 23.73, "Greece"],
    ["BCN", "Barcelona", "Europe/Madrid", 41.39, 2.18, "Spain"],
    ["BER", "Berlin", "Europe/Berlin", 52.52, 13.4, "Germany"],
    ["BRU", "Brussels", "Europe/Brussels", 50.84, 4.33, "Belgium"],
    ["BUH", "Bucharest", "Europe/Bucharest", 44.44, 26.1, "Romania"],
    ["BUD", "Budapest", "Europe/Budapest", 47.5, 19.08, "Hungary"],
    ["CPH", "Copenhagen", "Europe/Copenhagen", 55.67, 12.58, "Denmark"],
    ["DUB", "Dublin", "Europe/Dublin", 53.34, -6.25, "Ireland"],
    ["EDI", "Edinburgh", "Europe/London", 55.95, -3.22, "United Kingdom", "UK Scotland"],
    ["FRA", "Frankfurt", "Europe/Berlin", 50.1, 8.68, "Germany"],
    ["HEL", "Helsinki", "Europe/Helsinki", 60.18, 24.93, "Finland"],
    ["IST", "Istanbul", "Europe/Istanbul", 41.11, 29.01, "Türkiye", "Turkey"],
    ["KIE", "Kyiv", "Europe/Kyiv", 50.44, 30.51, "Ukraine", "Kiev"],
    ["LIS", "Lisbon", "Europe/Lisbon", 38.72, -9.15, "Portugal"],
    ["LON", "London", "Europe/London", 51.51, -0.13, "United Kingdom", "UK England"],
    ["MAD", "Madrid", "Europe/Madrid", 40.4, -3.69, "Spain"],
    ["MAN", "Manchester", "Europe/London", 53.5, -2.25, "United Kingdom", "UK England"],
    ["MIL", "Milan", "Europe/Rome", 45.47, 9.2, "Italy"],
    ["MOW", "Moscow", "Europe/Moscow", 55.75, 37.61, "Russia"],
    ["MUC", "Munich", "Europe/Berlin", 48.13, 11.57, "Germany"],
    ["OSL", "Oslo", "Europe/Oslo", 59.92, 10.75, "Norway"],
    ["PAR", "Paris", "Europe/Paris", 48.86, 2.35, "France"],
    ["PRG", "Prague", "Europe/Prague", 50.09, 14.46, "Czechia"],
    ["REK", "Reykjavík", "Atlantic/Reykjavik", 64.15, -21.95, "Iceland", "UTC GMT"],
    ["RIX", "Riga", "Europe/Riga", 56.95, 24.1, "Latvia"],
    ["ROM", "Rome", "Europe/Rome", 41.9, 12.48, "Italy"],
    ["SOF", "Sofia", "Europe/Sofia", 42.69, 23.31, "Bulgaria"],
    ["STO", "Stockholm", "Europe/Stockholm", 59.35, 18.1, "Sweden"],
    ["TLL", "Tallinn", "Europe/Tallinn", 59.43, 24.73, "Estonia"],
    ["VIE", "Vienna", "Europe/Vienna", 48.2, 16.36, "Austria"],
    ["WAW", "Warsaw", "Europe/Warsaw", 52.25, 21.0, "Poland"],
    ["ZRH", "Zürich", "Europe/Zurich", 47.38, 8.55, "Switzerland"],
  ],
  "North America": [
    ["ANC", "Anchorage", "America/Anchorage", 61.22, -149.9, "United States", "usa alaska"],
    ["ATL", "Atlanta", "America/New_York", 33.83, -84.4, "United States", "usa georgia"],
    ["AUS", "Austin", "America/Chicago", 30.27, -97.74, "United States", "usa texas"],
    ["BOS", "Boston", "America/New_York", 42.33, -71.07, "United States", "usa massachusetts"],
    ["YYC", "Calgary", "America/Edmonton", 51.08, -114.08, "Canada", "Alberta"],
    ["CHI", "Chicago", "America/Chicago", 41.83, -87.75, "United States", "usa illinois"],
    ["DFW", "Dallas", "America/Chicago", 32.82, -96.84, "United States", "usa texas"],
    ["DEN", "Denver", "America/Denver", 39.74, -104.99, "United States", "usa colorado"],
    ["DTT", "Detroit", "America/Detroit", 42.33, -83.08, "United States", "usa michigan"],
    ["YEA", "Edmonton", "America/Edmonton", 53.55, -113.5, "Canada", "Alberta"],
    ["GUA", "Guatemala City", "America/Guatemala", 14.62, -90.53, "Guatemala"],
    ["YHZ", "Halifax", "America/Halifax", 44.65, -63.6, "Canada", "Nova Scotia"],
    ["HAV", "Havana", "America/Havana", 23.13, -82.37, "Cuba"],
    ["HNL", "Honolulu", "Pacific/Honolulu", 21.31, -157.86, "United States", "usa hawaii"],
    ["HOU", "Houston", "America/Chicago", 29.82, -95.34, "United States", "usa texas"],
    ["KIN", "Kingston", "America/Jamaica", 17.98, -76.77, "Jamaica"],
    ["LAS", "Las Vegas", "America/Los_Angeles", 36.21, -115.22, "United States", "usa nevada"],
    ["LAX", "Los Angeles", "America/Los_Angeles", 33.99, -118.18, "United States", "usa california LA"],
    ["MEX", "Mexico City", "America/Mexico_City", 19.44, -99.13, "Mexico"],
    ["MIA", "Miami", "America/New_York", 25.79, -80.23, "United States", "usa florida"],
    ["MSP", "Minneapolis", "America/Chicago", 44.98, -93.25, "United States", "usa minnesota"],
    ["YMQ", "Montréal", "America/Toronto", 45.5, -73.59, "Canada", "Quebec"],
    ["NYC", "New York", "America/New_York", 40.71, -74.01, "United States", "usa NYC Manhattan"],
    ["YOW", "Ottawa", "America/Toronto", 45.42, -75.7, "Canada", "Ontario"],
    ["PTY", "Panama City", "America/Panama", 8.97, -79.53, "Panama"],
    ["PHL", "Philadelphia", "America/New_York", 40.0, -75.17, "United States", "usa pennsylvania"],
    ["PHX", "Phoenix", "America/Phoenix", 33.54, -112.07, "United States", "usa arizona"],
    ["PDX", "Portland", "America/Los_Angeles", 45.52, -122.68, "United States", "usa oregon"],
    ["SAN", "San Diego", "America/Los_Angeles", 32.82, -117.18, "United States", "usa california"],
    ["SFO", "San Francisco", "America/Los_Angeles", 37.77, -122.42, "United States", "usa california SF Bay Area"],
    ["SJO", "San José", "America/Costa_Rica", 9.94, -84.09, "Costa Rica"],
    ["SJU", "San Juan", "America/Puerto_Rico", 18.44, -66.13, "Puerto Rico"],
    ["SEA", "Seattle", "America/Los_Angeles", 47.57, -122.34, "United States", "usa washington"],
    ["YYT", "St. John’s", "America/St_Johns", 47.58, -52.68, "Canada", "Newfoundland St Johns"],
    ["YTO", "Toronto", "America/Toronto", 43.7, -79.42, "Canada", "Ontario"],
    ["YVR", "Vancouver", "America/Vancouver", 49.28, -123.12, "Canada", "British Columbia"],
    ["WAS", "Washington DC", "America/New_York", 38.9, -77.01, "United States", "usa District of Columbia"],
    ["YWG", "Winnipeg", "America/Winnipeg", 49.88, -97.17, "Canada", "Manitoba"],
  ],
  "Oceania": [
    ["ADL", "Adelaide", "Australia/Adelaide", -34.93, 138.6, "Australia"],
    ["APW", "Apia", "Pacific/Apia", -13.84, -171.74, "Samoa"],
    ["AKL", "Auckland", "Pacific/Auckland", -36.85, 174.76, "New Zealand"],
    ["BNE", "Brisbane", "Australia/Brisbane", -27.45, 153.03, "Australia"],
    ["CHT", "Chatham Islands", "Pacific/Chatham", -43.95, -176.55, "New Zealand"],
    ["DRW", "Darwin", "Australia/Darwin", -12.43, 130.85, "Australia"],
    ["EUC", "Eucla", "Australia/Eucla", -31.72, 128.87, "Australia"],
    ["HBA", "Hobart", "Australia/Hobart", -42.85, 147.3, "Australia"],
    ["CXI", "Kiritimati", "Pacific/Kiritimati", 1.87, -157.33, "Kiribati", "Christmas Island"],
    ["LDH", "Lord Howe Island", "Australia/Lord_Howe", -31.55, 159.08, "Australia"],
    ["MEL", "Melbourne", "Australia/Melbourne", -37.82, 144.97, "Australia"],
    ["NOU", "Nouméa", "Pacific/Noumea", -22.26, 166.44, "New Caledonia"],
    ["NHV", "Marquesas Islands", "Pacific/Marquesas", -9.0, -139.5, "French Polynesia", "Marquesas"],
    ["PPG", "Pago Pago", "Pacific/Pago_Pago", -14.28, -170.71, "American Samoa"],
    ["PPT", "Papeete", "Pacific/Tahiti", -17.53, -149.57, "French Polynesia"],
    ["PER", "Perth", "Australia/Perth", -31.95, 115.84, "Australia"],
    ["POM", "Port Moresby", "Pacific/Port_Moresby", -9.46, 147.19, "Papua New Guinea"],
    ["SUV", "Suva", "Pacific/Fiji", -18.13, 178.44, "Fiji"],
    ["SYD", "Sydney", "Australia/Sydney", -33.87, 151.21, "Australia"],
    ["WLG", "Wellington", "Pacific/Auckland", -41.3, 174.78, "New Zealand"],
  ],
  "South America": [
    ["ASU", "Asunción", "America/Asuncion", -25.29, -57.64, "Paraguay"],
    ["BOG", "Bogotá", "America/Bogota", 4.6, -74.09, "Colombia"],
    ["BSB", "Brasília", "America/Sao_Paulo", -15.78, -47.92, "Brazil"],
    ["BUE", "Buenos Aires", "America/Argentina/Buenos_Aires", -34.6, -58.4, "Argentina"],
    ["CCS", "Caracas", "America/Caracas", 10.5, -66.92, "Venezuela"],
    ["FEN", "Fernando de Noronha", "America/Noronha", -3.85, -32.42, "Brazil"],
    ["LPB", "La Paz", "America/La_Paz", -16.5, -68.15, "Bolivia"],
    ["LIM", "Lima", "America/Lima", -12.05, -77.05, "Peru"],
    ["MAO", "Manaus", "America/Manaus", -3.1, -60.0, "Brazil"],
    ["MDE", "Medellín", "America/Bogota", 6.28, -75.58, "Colombia"],
    ["MVD", "Montevideo", "America/Montevideo", -34.86, -56.17, "Uruguay"],
    ["UIO", "Quito", "America/Guayaquil", -0.21, -78.5, "Ecuador"],
    ["RIO", "Rio de Janeiro", "America/Sao_Paulo", -22.92, -43.23, "Brazil"],
    ["SCL", "Santiago", "America/Santiago", -33.45, -70.67, "Chile"],
    ["SAO", "São Paulo", "America/Sao_Paulo", -23.56, -46.63, "Brazil"],
  ],
}

// Some engines ship an older IANA database. Omit unsupported zones without breaking the dial.
const clockFormats = new Map<string, Intl.DateTimeFormat>()
function supportsZone(zone: string) {
  if (clockFormats.has(zone)) return true
  try {
    clockFormats.set(zone, new Intl.DateTimeFormat("en-GB", {
      timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "shortOffset",
    }))
    return true
  } catch {
    return false
  }
}
const regions = Object.entries(locations).map(([label, rows]) => ({
  label,
  cities: rows.filter((row) => supportsZone(row[2])).map(([id, name, zone, lat, lon, country, aliases = ""]) =>
    ({ id, name, zone, lat, lon, country, aliases })),
}))
export const cities = regions.flatMap((region) => region.cities)
const newYork = cities.find((city) => city.id === "NYC")!
const tokyo = cities.find((city) => city.id === "TYO")!

export const durations = [15, 30, 45, 60]
export type MeetingChoice = { startsAt: string; endsAt: string; zones: [string, string]; minutes: number }
type City = typeof cities[number]
type Dial = {
  ready: boolean
  left: City
  right: City
  start: number
  span: number
  position: number
  minutes: number
  dragging: boolean
  saved: boolean
  choosing: "left" | "right" | null
  highlighted: string | null
  query: string
}

const minute = 60_000
const step = 15 * minute
const day = 1440 * minute
const clamp = (n: number, max = 1) => Math.min(max, Math.max(0, n))
const timestamp = (s: Dial) => s.start + Math.round(s.position) * step
function local(at: number, city: City) {
  const parts = clockFormats.get(city.zone)!.formatToParts(at)
  const field = (name: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === name)!.value
  const hour = Number(field("hour"))
  const date = [field("year"), field("month"), field("day")].join("-")
  const month = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[Number(field("month")) - 1]
  return {
    date,
    dayName: `${field("weekday")}, ${month} ${Number(field("day"))}`,
    ordinal: Date.parse(date),
    wall: hour * 60 + Number(field("minute")),
    clock: `${hour % 12 || 12}:${field("minute")}`,
    meridiem: hour < 12 ? "AM" : "PM",
    offset: field("timeZoneName"),
  }
}

// Times in the picker describe the meeting being edited, even across a date
// boundary or daylight-saving change. Build this list only when it is opened.
function cityOptions(at: number) {
  return regions.map((region) => ({
    type: "group" as const,
    label: region.label,
    items: region.cities.map((city) => {
      const time = local(at, city)
      const offset = time.offset.replace("GMT", "UTC")
      return {
        value: city.id, label: city.name, country: city.country,
        clock: `${time.clock} ${time.meridiem}`, offset,
        keywords: [city.id, city.country, region.label, city.aliases, city.zone, offset],
      }
    }),
  }))
}
type CityOptions = ReturnType<typeof cityOptions>
type DialView = ReturnType<typeof describe> & { regions: CityOptions }

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'")
function matchCity(item: { label: string; value: string; keywords?: string[] }, query: string) {
  const q = plain(query)
  const label = plain(item.label)
  if (!q || label === q || plain(item.value) === q) return 4
  if (label.startsWith(q)) return 3
  if (label.includes(q)) return 2
  // "London" should select London. "Europe/London" includes Edinburgh too.
  return item.keywords?.some((word) => (!word.includes("/") || q.includes("/")) && plain(word).includes(q)) ? 1 : 0
}

// Real local days can contain 23, 24 or 25 hours. Find adjacent midnights in UTC
// and move through absolute instants so missing and repeated clock hours stay honest.
function midnight(date: number, city: City) {
  let before = -15 * 60
  let after = 15 * 60
  while (after - before > 1) {
    const mid = Math.floor((before + after) / 2)
    if (local(date + mid * minute, city).ordinal < date) before = mid
    else after = mid
  }
  return date + after * minute
}

function onDate(date: number, city: City, wall: number) {
  const start = midnight(date, city)
  // A date-line shift can skip an entire civil day. Start on the next real one.
  const span = (midnight(local(start, city).ordinal + day, city) - start) / step
  let position = 0
  while (position < span - 1 && local(start + position * step, city).wall < wall) position++
  return { start, span, position }
}

function upcoming(now: number) {
  const left = newYork
  const right = tokyo
  const date = local(now, left).ordinal
  let timing = onDate(date, left, 8 * 60 + 45)
  if (timing.start + timing.position * step < now) timing = onDate(date + day, left, 8 * 60 + 45)
  return { left, right, ...timing }
}

const rad = Math.PI / 180
// NOAA's fractional-year approximation, applied to UTC. Sufficient for the
// horizon and daylight ribbons, independent of political time zones.
function solar(at: number, city: City) {
  const year = new Date(at).getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  const gamma = 2 * Math.PI * (at - start - day / 2) / (Date.UTC(year + 1, 0, 1) - start)
  const { sin, cos } = Math
  const correction = 229.18 * (0.000075 + 0.001868 * cos(gamma) - 0.032077 * sin(gamma)
    - 0.014615 * cos(2 * gamma) - 0.040849 * sin(2 * gamma))
  const declination = 0.006918 - 0.399912 * cos(gamma) + 0.070257 * sin(gamma)
    - 0.006758 * cos(2 * gamma) + 0.000907 * sin(2 * gamma)
    - 0.002697 * cos(3 * gamma) + 0.00148 * sin(3 * gamma)
  const angle = (at % day / minute / 4 + correction / 4 + city.lon - 180) * rad
  const altitude = Math.asin(sin(city.lat * rad) * sin(declination) + cos(city.lat * rad) * cos(declination) * cos(angle)) / rad
  return { altitude, angle }
}

function describe(s: Dial) {
  const at = timestamp(s)
  const first = local(at, s.left)
  const second = local(at, s.right)
  const difference = Math.round((second.ordinal - first.ordinal) / day)
  return {
    cityA: s.left.name,
    cityB: s.right.name,
    codeA: s.left.id,
    codeB: s.right.id,
    timeA: first.clock,
    timeB: second.clock,
    amA: first.meridiem,
    amB: second.meridiem,
    date: first.dayName,
    rollover: difference === 0 ? "" : `${difference > 0 ? "+" : "−"}${Math.abs(difference)} day${Math.abs(difference) === 1 ? "" : "s"}`,
    duration: `${s.minutes} min`,
    action: s.saved ? "Downloaded" : "Add to calendar",
    label: `${s.left.name} ${first.dayName} ${first.clock} ${first.meridiem} ${first.offset}. ${s.right.name} ${second.dayName} ${second.clock} ${second.meridiem} ${second.offset}.`,
  }
}

function download(el: HTMLElement, s: Dial) {
  const at = timestamp(s)
  const end = at + s.minutes * minute
  const detail: MeetingChoice = {
    startsAt: new Date(at).toISOString(),
    endsAt: new Date(end).toISOString(),
    zones: [s.left.zone, s.right.zone],
    minutes: s.minutes,
  }
  // Hosts may prevent the default download and open their own calendar instead.
  if (!el.dispatchEvent(new CustomEvent("keyframery:meeting", { detail, bubbles: true, cancelable: true }))) return false
  const utc = (date: number) => new Date(date).toISOString().replace(/[-:]/g, "").replace(".000", "")
  const file = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Keyframery//Daylight Dial//EN", "BEGIN:VEVENT",
    `UID:${at}-${s.left.id}-${s.right.id}@keyframery.local`, `DTSTAMP:${utc(Math.floor(Date.now() / 1000) * 1000)}`,
    `DTSTART:${utc(at)}`, `DTEND:${utc(end)}`,
    `SUMMARY:${s.left.name} and ${s.right.name} meeting`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n")
  const anchor = el.ownerDocument.createElement("a")
  const url = URL.createObjectURL(new Blob([file], { type: "text/calendar;charset=utf-8" }))
  anchor.href = url
  anchor.download = `${s.left.id}-${s.right.id}-${local(at, s.left).date}.ics`
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}

type Paint = CanvasRenderingContext2D
const mix = (a: number, b: number, t: number) => {
  const part = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t)
  return part(16) << 16 | part(8) << 8 | part(0)
}
const color = (value: number) => "#" + value.toString(16).padStart(6, "0")
const palette = [
  // sun elevation, upper sky, horizon, distant blocks, waterfront, water
  [-19, 0x111a44, 0x81699f, 0x463d73, 0x111a3b, 0x0b1532],
  [-6, 0x45417d, 0xeb8794, 0x935782, 0x302b58, 0x191d43],
  [3, 0xeca18a, 0xffce79, 0xc2745f, 0x67384a, 0x321f3d],
  [16, 0xffc58d, 0xffebbc, 0xd6927b, 0x663d4e, 0x342643],
  [36, 0x86cbe6, 0xfcebd5, 0x8ab4c9, 0x254766, 0x132b49],
]
function lighting(altitude: number) {
  const i = palette.findIndex((row) => row[0] > altitude)
  if (i === -1) return palette[palette.length - 1]
  if (i === 0) return palette[0]
  const a = palette[i - 1]
  const b = palette[i]
  const t = (altitude - a[0]) / (b[0] - a[0])
  return b.map((value, index) => mix(a[index], value, t))
}

function circle(c: Paint, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

// Origin at the waterline. All landmarks are silhouettes drawn in a 500-unit half.
function landmark(c: Paint, city: City, dark: string, lit: string, evening: number, scaleY: number) {
  function mass(path: string, fill = dark) {
    c.fillStyle = fill
    c.fill(new Path2D(path))
  }
  function stroke(path: string, width: number, fill = dark) {
    c.strokeStyle = fill
    c.lineWidth = width
    c.stroke(new Path2D(path))
  }
  function facade(x: number, y: number, w: number, h: number) {
    c.fillStyle = dark
    c.fillRect(x, y, w, h)
    c.fillStyle = lit
    c.fillRect(x, y, w * 0.28, h)
    for (let row = 7; row < h - 2; row += 7) {
      c.fillStyle = evening > 0.25 && row % 4 !== 0 ? "#ffd797" : "#ffffff38"
      c.fillRect(x + 3, y + row, w * 0.18, 1.7)
      c.fillRect(x + w * 0.61, y + row, w * 0.26, 1.7)
    }
  }
  if (city.id === "NYC") {
    stroke("M131 0V-190M212 0V-163M327 0V-143", 2)
    mass("M112 0V-119H118V-134H123V-144H128V-160H134V-144H139V-134H144V-119H150V0ZM194 0V-96L198 -107Q212 -121 212 -147Q213 -121 226 -107L230 -96V0ZM307 0L317 -110H338L349 0Z")
    facade(112, -118, 38, 115)
    facade(119, -134, 24, 24)
    facade(196, -97, 32, 96)
    for (let n = 0; n < 4; n++) stroke(`M${198 + n * 3} ${-100 - n * 5}q${14 - n * 3} -15 ${28 - n * 6} 0`, 1.2, lit)
    mass("M307 0L317 -109 333 0Z", lit)
    stroke("M131 -180V-189M327 -131V-142", 2, "#ffb37e")
  } else if (city.id === "SFO") {
    mass("M63 0L97 -161 121 0Z")
    mass("M63 0L97 -161 92 0Z", lit)
    facade(134, -101, 36, 100)
    const red = evening > 0.5 ? "#c76556" : "#b34539"
    stroke("M194 -56Q230 -77 267 -144Q360 -31 452 -131Q483 -93 518 -82", 3, red)
    for (let i = 0; i < 20; i++) {
      const t = i / 20
      const h = -144 + 226 * t - 213 * t * t
      stroke(`M${267 + 185 * t} ${h}V-70`, 1.4, red)
    }
    for (const x of [267, 452]) {
      stroke(`M${x - 8} 0V-151M${x + 8} 0V-151`, 5, red)
      for (let h = -143; h < -20; h += 20) stroke(`M${x - 9} ${h}h18`, 3.5, red)
    }
    stroke("M182 -70H510", 8, red)
  } else if (city.id === "LON") {
    stroke("M188 -4L212 -104L236 -4", 4)
    c.save()
    c.translate(212, -102)
    c.scale(Math.min(1, scaleY), Math.min(1, 1 / scaleY))
    c.translate(-212, 102)
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * 2 * i / 26
      stroke(`M212 -102L${212 + 62 * Math.cos(a)} ${-102 + 62 * Math.sin(a)}`, 0.8)
      circle(c, 212 + 62 * Math.cos(a), -102 + 62 * Math.sin(a), 2.7, evening > 0.5 ? "#fff4d8" : dark)
    }
    c.beginPath()
    c.arc(212, -102, 62, 0, Math.PI * 2)
    c.strokeStyle = dark
    c.lineWidth = 2.8
    c.stroke()
    c.restore()
    mass("M335 0V-107H332V-118H338V-138L351 -176 364 -138V-118H370V-107H367V0Z")
    facade(335, -72, 32, 72)
    c.save()
    c.translate(351, -92)
    c.scale(Math.min(1, scaleY), Math.min(1, 1 / scaleY))
    circle(c, 0, 0, 12, "#ffedbc")
    stroke("M0 -9V0L5 5", 2)
    c.restore()
    mass("M34 0L74 -151 85 0Z")
  } else if (city.id === "PAR") {
    c.save()
    c.translate(265, 0)
    stroke("M0 -200V-168", 2.6)
    mass("M-82 0C-34 -63 -9 -111 -5 -175H5C9 -111 34 -63 82 0H55Q0 -85 -55 0ZM0 -128L-19 -68H19Z")
    stroke("M-24 -95H24M-57 -45H57", 7)
    for (let i = 0; i < 7; i++) stroke(`M${-14 - i * 5} ${-91 + i * 8}h${28 + i * 10}`, 1.1, lit)
    circle(c, 0, -195, 2.8, "#ffedc2")
    c.restore()
    mass("M19 0V-62H27V-74Q27 -99 48 -112Q69 -99 69 -74V-62H87V0Z")
  } else if (city.id === "BOM") {
    mass("M216 0V-83H225V-95L235 -109 245 -95V-83H253V-103H268V-85H311V-103H326V-83H334V-95L344 -109 354 -95V-83H363V0H318V-38Q317 -62 290 -70Q263 -62 262 -38V0Z")
    stroke("M211 -80H367M216 -19H259M320 -19H365", 4, lit)
    for (let n = 0; n < 4; n++) {
      const x = [226, 244, 329, 347][n]
      stroke(`M${x} -30V-50q6 -10 12 0V-30`, 4, lit)
    }
    stroke("M270 -84Q270 -109 290 -126Q310 -109 310 -84", 8)
    for (const x of [43, 151]) {
      stroke(`M${x - 8} 0L${x} -128L${x + 8} 0`, 4)
      for (let j = -3; j <= 3; j++) stroke(`M${x} -114L${x + j * 17} -35`, 1.1)
    }
    stroke("M0 -35H208", 6)
  } else if (city.id === "TYO") {
    const tower = evening > 0.3 ? "#ffa05a" : "#c84734"
    c.save()
    c.translate(341, 0)
    if (evening > 0.25) {
      const glow = c.createRadialGradient(0, -81, 3, 0, -81, 83)
      glow.addColorStop(0, "#ff7f445e")
      glow.addColorStop(1, "#ff7f4400")
      circle(c, 0, -81, 83, glow)
    }
    for (const dir of [-1, 1]) {
      c.save()
      c.scale(dir, 1)
      stroke("M4 -154Q8 -65 51 0M4 -110Q9 -56 31 0", 5, tower)
      stroke("M0 -42Q23 -38 34 -5", 5, tower)
      c.restore()
    }
    for (let j = 0; j < 9; j++) {
      const w = 4 + j * j * 0.34
      stroke(`M${-w} ${-148 + j * 13}h${w * 2}l${-w * 2} 13h${w * 2}l${-w * 2} -13`, 1.8, tower)
    }
    stroke("M0 -133V-194", 4.2, tower)
    stroke("M0 -174V-181M0 -149V-160M-23 -74H23M-11 -129H11", 5.2, "#ffe0b0")
    stroke("M-24 -80H24M-13 -134H13M-26 -44H26", 3.8, tower)
    circle(c, 0, -195, 2.2, "#fff0c9")
    c.restore()
    mass("M84 0L91 -128H83L77 -146H110L105 -128H97L104 0Z")
    stroke("M94 -141V-191", 4)
    stroke("M80 -138H109M86 -161H102", 3.6, "#f0bfd9")
  } else if (city.id === "SYD") {
    stroke("M0 -40Q101 -205 212 -40M0 -40Q101 -163 212 -40", 5)
    for (let i = 0; i < 15; i++) {
      const t = i / 14
      stroke(`M${212 * t} ${-40 - 330 * t * (1 - t)}V-40`, 2)
    }
    stroke("M0 -40H240", 9)
    const ivory = evening > 0.35 ? "#f3d5ad" : "#faf0cd"
    mass("M202 -15Q195 -64 162 -93Q226 -91 259 -16ZM248 -15Q237 -90 190 -142Q298 -118 317 -16ZM305 -16Q331 -125 432 -106Q359 -86 350 -15ZM357 -15Q370 -60 454 -64Q402 -47 391 -15Z", ivory)
    mass("M222 -15Q248 -53 241 -54L257 -15ZM314 -15Q336 -74 391 -94L350 -15Z", lit)
    stroke("M179 -12H415", 14)
  } else if (city.id === "DXB") {
    // The setbacks wrap around the spire rather than climbing in lockstep.
    stroke("M184 0V-209", 2.8)
    for (let i = 0; i < 8; i++) {
      const y = -62 - i * 15
      const x = 145 + 5 * i
      facade(x, y, 79 - 10 * i, -y)
    }
    mass("M309 0Q369 -37 354 -120Q431 -72 411 0ZM351 -116L346 0H338Z")
    mass("M364 -105Q407 -66 403 -15L372 -19Z", lit)
    stroke("M353 -123L371 0M328 -89H360", 4)
    circle(c, 184, -207, 2.1, "#fff4c5")
  } else if (city.id === "SIN") {
    for (const x of [159, 231, 303]) {
      mass(`M${x - 19} 0q26 -57 18 -117h43q9 54 0 117Z`)
      facade(x, -108, 40, 108)
      stroke(`M${x - 7} 0q20 -67 12 -116`, 3, lit)
    }
    mass("M120 -127Q230 -122 385 -133Q374 -118 354 -114H142Z")
    stroke("M141 -123Q252 -120 373 -129", 2.5, evening > 0.45 ? "#ffd18d" : lit)
    mass("M43 -20Q46 -48 16 -69Q53 -69 66 -40Q54 -62 83 -89Q98 -49 78 -40Q93 -66 127 -68Q109 -52 100 -20Z", lit)
  } else if (city.id === "KTM") {
    mass("M75 0V-37Q91 -96 158 -99Q219 -95 239 -32V0Z", evening > 0.45 ? "#d39f7f" : "#f8d9ac")
    facade(140, -124, 36, 31)
    mass("M134 -124L158 -171 181 -124Z", "#f6b761")
    stroke("M158 -171V-185M131 -123H183", 3)
    for (const x of [14, 302]) {
      stroke(`M158 -171Q${(158 + x) / 2} -99 ${x} -60`, 1)
      for (let i = 1; i <= 16; i++) {
        const t = i / 17
        const y = -171 + 144 * t - 33 * t ** 2
        const u = 158 + (x - 158) * t
        stroke(`M${u} ${y}l-1 7`, 5, ["#e56b52", "#e7b655", "#5ab6ae", "#568ecc"][i % 4])
      }
    }
    for (let i = 0; i < 4; i++) {
      const w = 56 - i * 9
      const y = -46 - i * 24
      facade(331 - w / 2, y, w, 42)
      mass(`M${331 - w} ${y}q${w * 0.72} 0 ${w} -28q${w * 0.31} 26 ${w} 28l-6 5h${12 - w * 2}Z`)
    }
    stroke("M331 -145V-157", 3)
  } else if (city.id === "DEL") {
    mass("M86 0V-20H96V-107H87V-125H100V-137H108V-145H206V-137H214V-125H227V-107H218V-20H228V0H185V-58A28 28 0 0 0 129 -58V0Z")
    stroke("M92 -118H222M103 -102H211M101 -29H124M190 -29H213", 3, lit)
    for (const x of [329, 414]) {
      stroke(`M${x} 0V-92`, 9)
      mass(`M${x - 10} -81q1 -14 10 -19q9 5 10 19Z`)
    }
    mass("M323 0V-50H338Q333 -90 371 -110Q408 -90 404 -50H420V0Z")
    stroke("M371 -106V-125M334 -52H411", 3)
  } else if (["BER", "YTO", "SEA", "AKL"].includes(city.id)) {
    const x = city.id === "BER" ? 152 : 282
    c.save()
    c.translate(x, 0)
    stroke("M0 0V-200", 3)
    mass("M-12 0L-5 -135H5L12 0Z")
    if (city.id === "BER") {
      circle(c, 0, -128, 20, dark)
      stroke("M-19 -127H19M0 -181V-190", 3, evening > 0.5 ? "#ffbd7d" : lit)
      facade(167, -101, 58, 102)
      stroke("M165 -101L182 -122H227", 3)
    } else {
      const wide = city.id === "SEA"
      if (wide) stroke("M-26 0Q11 -82 -28 -122M26 0Q-11 -82 28 -122", 5)
      if (wide) c.scale(1.28, 1)
      mass("M-39 -132L-18 -116H18L39 -132L21 -141H-21Z")
      stroke("M-27 -130H27M-9 -164H9M0 -185V-193", 4, evening > 0.5 ? "#ffc391" : lit)
    }
    c.restore()
    facade(56, -103, 41, 104)
  } else if (city.id === "SAO") {
    // Two curving carriageways pass behind the X of the cable-stayed bridge.
    facade(70, -109, 36, 109)
    facade(124, -91, 29, 91)
    for (let i = 0; i < 14; i++) {
      const x = 181 + i * 20
      stroke(`M${x} -33L${i < 7 ? 277 + i * 2 : 341 - (i - 7) * 2} ${-160 + Math.abs(i - 6.5) * 10}`, 1.45, evening > 0.45 ? "#ffc682" : dark)
    }
    stroke("M276 0L345 -173M346 0L275 -173", 10)
    stroke("M148 -32Q319 -56 476 -20M143 -20Q319 -52 472 -44", 6)
    stroke("M272 0L341 -173M342 0L271 -173", 1.8, lit)
  } else {
    // Different districts get a stable cluster of towers in the foreground.
    const phase = Math.abs(city.lon) * 0.3
    for (let i = 0; i < 5; i++) {
      const w = 31 + Math.round(9 * Math.cos(i + phase))
      const x = Math.round(54 + i * 78 + 21 * Math.sin(phase + i))
      const h = Math.round(104 + 39 * Math.sin(phase + i * 4 + city.lat))
      facade(x, -h, w, h + 1)
      if ((city.id.charCodeAt(i % 3) + i) % 3 === 0) {
        facade(x + 4, -h - 14, w - 8, 16)
        stroke(`M${x + w / 2} ${-h - 11}v-22`, 2)
      } else if (i % 2) mass(`M${x} ${-h}l${w} -17v18Z`)
    }
  }
}

function skyline(c: Paint, city: City, at: number, h: number, right: boolean) {
  let seed = city.name.charCodeAt(0) * 128 + city.name.length
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const { altitude, angle } = solar(at, city)
  const [, sky, horizon, far, near, water] = lighting(altitude)
  const dusk = clamp((4 - altitude) / 15)
  const highWater = h * 0.845
  const gradient = c.createLinearGradient(0, 0, 0, highWater)
  gradient.addColorStop(0, color(sky))
  gradient.addColorStop(0.82, color(horizon))
  gradient.addColorStop(1, color(mix(horizon, far, 0.56)))
  c.fillStyle = gradient
  c.fillRect(0, 0, 1000, h)
  c.save()
  c.translate(right ? 500 : 0, 0)
  const size = Math.min(1.5, h / 360)
  for (let i = 0; i < 98; i++) {
    const x = random() * 520
    const y = random() * highWater
    const light = random()
    const overClock = (right ? x > 212 : x < 288) && y < h * 0.42
    c.globalAlpha = light * dusk * (overClock ? 0.16 : 1)
    circle(c, x, y, (0.5 + light) * size, "#fff7df")
    if (light > 0.958) {
      c.fillStyle = "#fffae7"
      c.fillRect(x - 0.7, y - 5, 1.4, 10)
      c.fillRect(x - 4, y - 0.7, 8, 1.4)
    }
  }
  c.globalAlpha = 1

  // The moon is an illustrated night indicator, opposite the sun's path.
  const night = altitude < -3
  const compact = clamp((h - 396) / 245)
  const x = (right ? 149 : 351) + Math.sin(angle) * (night ? -55 : 55)
  const y = h * (0.81 - clamp(Math.abs(altitude + 3) / 34) ** 0.68 * (0.575 - compact * 0.202))
  const radius = Math.min(night ? 38 : 51, h * (night ? 0.064 : 0.093))
  const light = c.createRadialGradient(x, y, 0, x, y, radius * 3.4)
  light.addColorStop(0, night ? "#ebebff4a" : "#fffbe6c0")
  light.addColorStop(1, night ? "#eeeaff00" : "#fff1a300")
  circle(c, x, y, radius * 3.4, light)
  if (night) {
    c.save()
    c.translate(x, y)
    c.rotate(-0.41)
    c.scale(radius, radius)
    c.fillStyle = "#fff6d5"
    c.fill(new Path2D("M0 -1A1 1 0 1 0 .93 .38A.91 .91 0 0 1 0 -1"))
    c.restore()
  } else circle(c, x, y, radius, "#fffddc")

  c.globalAlpha = (1 - dusk) * 0.57
  for (let i = 0; i < 8; i++) {
    const cx = ((random() * 670 + (at % day) / day * 140) % 670) - 100
    const cy = highWater * (0.29 + random() * 0.5)
    c.fillStyle = "#fff4df"
    c.beginPath()
    c.ellipse(cx, cy, 14 + random() * 56, 0.7 + random() * 2.5, 0, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
  c.save()
  c.translate(0, highWater)
  const scaleY = Math.min(1.77, h / 490)
  c.scale(1, scaleY)
  function buildings(level: number, tone: number, height: number) {
    let start = -69
    while (start < 575) {
      const w = 9 + random() * 25
      const distance = (right ? start : 500 - start) / 500
      const top = (12 + random() * height) * clamp(0.23 + distance * 1.85) + 2
      c.fillStyle = color(tone)
      c.fillRect(start, -top, w, top + 1)
      if (random() < 0.5) c.fillRect(start + 3, -top - 4, w * 0.5, 5)
      c.fillStyle = "#ffffff12"
      c.fillRect(start, -top, w * 0.27, top)
      if (level > 0) {
        for (let py = top - 5; py > 2; py -= 7) {
          for (let px = 3; px < w - 3; px += 6) {
            const chance = random()
            c.globalAlpha = clamp((dusk * 0.8 - chance) * 6) * 0.94 + 0.045
            c.fillStyle = chance > 0.48 ? "#f3a476" : "#ffe3ae"
            c.fillRect(start + px, -py, 2.6, 2.7)
          }
        }
        c.globalAlpha = 1
      }
      start += w - 1
    }
  }
  if (["YVR", "KTM", "CPT", "SCL", "ZRH", "DEN"].includes(city.id)) {
    c.fillStyle = color(mix(far, horizon, 0.39))
    c.fill(new Path2D("M-71 0V-87L0 -109L35 -102L104 -152L147 -123L176 -139L243 -95L283 -121L315 -106L389 -173L407 -147L428 -158L518 -101L563 -144V0Z"))
    c.fillStyle = color(mix(far, horizon, 0.78))
    c.fill(new Path2D("M82 -136L104 -152L125 -138L112 -141L105 -135L97 -141ZM353 -140L389 -173L404 -151L389 -158L376 -144L374 -150Z"))
  }
  buildings(0, far, 91)
  buildings(1, mix(far, near, 0.55), 64)
  landmark(c, city, color(near), color(mix(near, horizon, 0.36)), dusk, scaleY)
  buildings(2, mix(near, water, 0.3), 25)
  c.restore()
  c.restore()

  // Reflect the exact skyline into the bay, breaking it into lit ripples.
  const river = c.createLinearGradient(0, highWater, 0, h)
  river.addColorStop(0, color(mix(water, horizon, 0.5)))
  river.addColorStop(1, "#101b31")
  c.fillStyle = river
  c.fillRect(0, highWater, 1000, h - highWater)
  c.save()
  c.translate(0, highWater)
  c.scale(1, -0.38)
  c.globalAlpha = 0.4
  c.drawImage(c.canvas, 0, -highWater, 1000, h)
  c.restore()
  for (let i = 0; i < 215; i++) {
    const deep = random() ** 2
    const px = (right ? 500 : 0) + random() * 500
    const py = highWater + deep * (h - highWater)
    const width = random() * 18 + 5
    c.fillStyle = dusk > 0.5 && i % 5 === 0 ? "#ffc995aa" : "#ffffff4d"
    c.fillRect(px, py, width, 1)
    if (i % 2 === 0) {
      c.fillStyle = night ? "#e3d3f78c" : "#fff3b995"
      c.fillRect(x + (right ? 500 : 0) + (random() - 0.5) * radius * 2, py, width * 0.8, 1.4)
    }
  }
  // Approximate the backdrop at the clock's baseline without reading pixels.
  return mix(sky, horizon, .32)
}

function panorama(canvas: HTMLCanvasElement) {
  const half = canvas.ownerDocument.createElement("canvas")
  const c = canvas.getContext("2d")!
  const b = half.getContext("2d")!
  const previous = canvas.ownerDocument.createElement("canvas")
  let from = ""
  let transition = 0
  let stopMotion: (() => void) | undefined
  let shown = 0
  let dayStart = 0
  let leftSky = 0, rightSky = 0
  function ink(left: number, right: number) {
    const light = (rgb: number) => .21 * (rgb >> 16) + .72 * ((rgb >> 8) & 255) + .07 * (rgb & 255) >= 128
    leftSky = left
    rightSky = right
    canvas.toggleAttribute("data-light-a", light(left))
    canvas.toggleAttribute("data-light-b", light(right))
  }
  const stop = () => {
    cancelAnimationFrame(transition)
    stopMotion?.()
    stopMotion = undefined
  }
  const draw = (s: Dial) => {
    const width = Math.min(2000, canvas.clientWidth * 2)
    const height = Math.min(900, canvas.clientHeight * 2)
    if (!width || !height) return
    const pair = s.left.id + s.right.id
    const swap = !!from && (from !== pair || (!!motion && s.start !== dayStart))
    dayStart = s.start
    // A remount can reuse the visible canvas, but always creates a new second sky.
    const resize = !from || width !== canvas.width || height !== canvas.height
    const h = height * 1000 / width
    const at = s.start + s.position * step
    if (resize) {
      canvas.width = half.width = width
      canvas.height = half.height = height
      c.setTransform(width / 1000, 0, 0, width / 1000, 0, 0)
      b.setTransform(width / 1000, 0, 0, width / 1000, 0, 0)
    }
    from = pair
    stop()
    const fade = swap && !resize && !matchMedia("(prefers-reduced-motion: reduce)").matches
    if (fade) {
      previous.width = width
      previous.height = height
      previous.getContext("2d")!.drawImage(canvas, 0, 0)
    }
    const beforeLeft = leftSky, beforeRight = rightSky
    function paint(at: number) {
      shown = at
      const left = skyline(c, s.left, at, h, false)
      const right = skyline(b, s.right, at, h, true)
      ink(left, right)
      const mask = b.createLinearGradient(327, 0, 673, 0)
      for (let i = 0; i <= 12; i++) {
        const p = i / 12
        mask.addColorStop(p, `rgb(0 0 0 / ${p * p * (3 - 2 * p)})`)
      }
      b.globalCompositeOperation = "destination-in"
      b.fillStyle = mask
      b.fillRect(0, 0, 1000, h)
      b.globalCompositeOperation = "source-over"
      c.drawImage(half, 0, 0, 1000, h)
      const shadows = c.createLinearGradient(0, h * 0.86, 0, h)
      shadows.addColorStop(0, "#101b3100")
      shadows.addColorStop(0.65, "#101b314e")
      shadows.addColorStop(1, "#101b31")
      c.fillStyle = shadows
      c.fillRect(0, h * 0.86, 1000, h * 0.14)
    }
    if (motion && !swap && !resize && !s.dragging && shown && at !== shown) {
      // Move the sun and the window lights through the actual local times between stops.
      const origin = shown
      stopMotion = motion(canvas, 340, (p) => paint(origin + (at - origin) * clamp(p)), { ease: "house" })
      return
    }
    paint(at)
    if (!fade) return
    // Cross-fade the actual pictures. A new grab interrupts on the next frame.
    b.drawImage(canvas, 0, 0, 1000, h)
    const afterLeft = leftSky, afterRight = rightSky
    const blend = (progress: number) => {
      ink(mix(beforeLeft, afterLeft, progress), mix(beforeRight, afterRight, progress))
      c.drawImage(half, 0, 0, 1000, h)
      c.globalAlpha = 1 - progress
      c.drawImage(previous, 0, 0, 1000, h)
      c.globalAlpha = 1
    }
    if (motion) {
      blend(0)
      stopMotion = motion(canvas, 380, blend, { ease: "house" })
      return
    }
    const began = performance.now()
    const ms = 310 * (parseFloat(getComputedStyle(canvas).getPropertyValue("--kf-speed")) || 1)
    const dissolve = (now: number) => {
      const progress = clamp((now - began) / ms)
      blend(1 - (1 - progress) ** 2)
      if (progress < 1) transition = requestAnimationFrame(dissolve)
    }
    dissolve(began)
  }
  return { draw, stop }
}

function ribbons(canvas: HTMLCanvasElement, s: Dial) {
  const width = Math.min(2200, canvas.clientWidth * 2)
  if (!width) return
  canvas.width = width
  canvas.height = 106
  const c = canvas.getContext("2d")!
  c.scale(2, 2)
  const w = width / 2
  const count = Math.ceil(w / 2)
  const rays = Array.from({ length: count + 1 }, (_, i) => {
    const at = s.start + (s.span - 1) * step * i / count
    return [s.left, s.right].map((city) => clamp((solar(at, city).altitude + 2.83) / 4))
  })
  // Each strand is visible for the hours its city has daylight. They merge
  // into a two-color ribbon where the two cities share the light.
  for (const row of [0, 1]) {
    let y = 0
    c.lineWidth = 4
    c.lineCap = "round"
    for (const [index, pair] of rays.entries()) {
      const sun = pair[row]
      const level = 16 + (row ? 1 : -1) * (7 - 5 * Math.min(...pair))
      if (index > 0) {
        c.strokeStyle = color(mix(0x354158, row ? 0xb5defe : 0xffcd83, sun))
        c.beginPath()
        c.moveTo((index - 1) * w / count, y)
        c.lineTo(index * w / count, level)
        c.stroke()
      }
      y = level
    }
  }
  c.font = '11px system-ui, sans-serif'
  c.fillStyle = "#acb6c7"
  c.textAlign = "center"
  for (let i = 0; i < s.span; i++) {
    const x = i / (s.span - 1) * w
    const wall = local(s.start + i * step, s.left).wall
    if (wall % 60 !== 0) continue
    c.fillRect(x, 31, 1, 3)
    if (wall % (w < 192 ? 480 : w < 350 ? 360 : 240) !== 0) continue
    c.textAlign = i === 0 ? "left" : "center"
    c.fillText(wall === 0 ? "12am" : wall < 720 ? `${wall / 60}am` : `${wall / 60 - 12 || 12}pm`, x, 49)
  }
}

export const daylightDial = definePrimitive({
  name: "daylight-dial",
  // Keep server and initial client markup identical. Only the mounted dial reads today's date.
  state: (): Dial => ({
    ready: false, left: newYork, right: tokyo, start: 0, span: 96, position: 35,
    minutes: 30, dragging: false, saved: false, choosing: null, query: "", highlighted: null,
  }),
  controlled: ["left", "right", "start", "position", "minutes"],
  api: (context) => {
    const { store } = context
    let options: CityOptions = []
    const listbox = createListbox(context, {
      key: "highlighted",
      focus: "virtual",
      items: () => options,
      query: () => store.get().query,
      filter: () => matchCity,
    })
    let unbind: (() => void) | undefined
    context.onDestroy(() => unbind?.())

    function choose(position: number) {
      if (!Number.isFinite(position)) return
      unbind?.()
      unbind = undefined
      store.set({ position: Math.round(clamp(position, store.get().span - 1)), dragging: false, saved: false })
    }
    function drag(event: PointerEvent, element: HTMLElement, relative: boolean) {
      if (event.button !== 0 || !event.isPrimary) return
      unbind?.()
      const { position, span } = store.get()
      const box = element.getBoundingClientRect()
      const origin = (event.clientX - box.left) * (span - 1) / box.width
      const grab = relative || Math.abs(origin - position) * box.width / (span - 1) < 19 ? position - origin : 0
      const move = (x: number) => {
        const next = (x - box.left) / box.width * (span - 1) + grab
        store.set({ position: clamp(next, span - 1), dragging: true, saved: false })
      }
      move(event.clientX)
      unbind = bindDrag(element, event, {
        cancelOnEscape: true,
        onMove: ({ x }) => move(x),
        onEnd: (_, canceled) => {
          unbind = undefined
          choose(canceled ? position : store.get().position)
        },
      })
    }
    function setCity(side: string, id: string) {
      const next = cities.find((city) => city.id === id)
      const s = store.get()
      if (!next || (side !== "left" && side !== "right") || s[side].id === id) return
      const left = side === "left" ? next : id === s.left.id ? s.right : s.left
      const right = side === "right" ? next : id === s.right.id ? s.left : s.right
      const at = timestamp(s)
      const date = local(at, left).ordinal
      const start = midnight(date, left)
      const span = (midnight(date + day, left) - start) / step
      unbind?.()
      store.set({ left, right, start, span, position: (at - start) / step, saved: false, dragging: false })
    }
    function close(restore = true) {
      const { choosing } = store.get()
      if (!choosing) return
      store.set({ choosing: null, query: "", highlighted: null })
      if (restore) context.element("picker", choosing)?.focus({ preventScroll: true })
    }
    function pick(id: string) {
      const { choosing } = store.get()
      if (choosing) setCity(choosing, id)
      close()
    }
    return {
      choose, drag, setCity, listbox, pick, close,
      mount() {
        if (!store.get().ready) store.set({ ...upcoming(Date.now()), ready: true })
      },
      open(side: string, event: Event) {
        if (side !== "left" && side !== "right") return
        event.preventDefault()
        const s = store.get()
        if (s.choosing) return
        options = cityOptions(timestamp(s))
        store.set({ choosing: side, query: "", highlighted: s[side].id })
      },
      search(query: string) {
        store.set({ query: query.trim() })
        listbox.move("first")
      },
      navigate(event: KeyboardEvent) {
        if (event.isComposing) return
        const { highlighted } = store.get()
        if (event.key === "Escape") {
          event.preventDefault()
          event.stopPropagation()
          close()
        } else if (event.key === "Enter") {
          event.preventDefault()
          if (highlighted) pick(highlighted)
        } else listbox.keydown(event)
      },
      setDate(date: string) {
        const value = Date.parse(date)
        if (!Number.isFinite(value) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
        const s = store.get()
        unbind?.()
        store.set({ ...onDate(value, s.left, local(timestamp(s), s.left).wall), saved: false, dragging: false })
      },
      setDuration(minutes: number) {
        if (durations.includes(minutes)) store.set({ minutes, saved: false })
      },
      save() {
        const root = context.element("root")
        if (root) store.set({ saved: download(root, store.get()) })
      },
      keydown(event: KeyboardEvent) {
        const { position, span } = store.get()
        const next = { ArrowLeft: position - 1, ArrowRight: position + 1, ArrowUp: position + 1, ArrowDown: position - 1,
          PageUp: position + 4, PageDown: position - 4, Home: 0, End: span - 1 }[event.key]
        if (next === undefined) return
        event.preventDefault()
        choose(next)
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, DialView>({
      state: (s, { api }) => ({
        ...describe(s),
        regions: s.choosing ? api.listbox.items() as CityOptions : [],
      }),
      attrs: (s) => {
        const at = s.start + s.position * step
        const a = solar(at, s.left).altitude
        const b = solar(at, s.right).altitude
        return {
          "data-kf-engine": motion ? "motion" : undefined,
          "data-loading": s.ready ? undefined : "",
          "data-dragging": s.dragging ? "" : undefined,
          "data-saved": s.saved ? "" : undefined,
          "data-sun-a": a >= -0.833 ? "" : undefined,
          "data-sun-b": b >= -0.833 ? "" : undefined,
          style: css({ "--dd-time": `${s.position / (s.span - 1) * 100}%` }),
        }
      },
      bind: (_, { api }) => api.mount(),
    }),
    sky: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      bind: (el, { store }) => {
        const view = panorama(el as HTMLCanvasElement)
        let prior = ""
        const draw = () => {
          const s = store.get()
          if (s.ready) view.draw(s)
        }
        const observer = new ResizeObserver(draw)
        observer.observe(el)
        const release = store.subscribe(() => {
          const s = store.get()
          const next = `${s.left.id}${s.right.id}-${s.start}-${s.position}-${s.dragging}`
          if (prior !== next) draw()
          prior = next
        })
        return () => { observer.disconnect(); release(); view.stop() }
      },
      on: { pointerdown: (event, { api, el }) => { if (el) api.drag(event as PointerEvent, el, true) } },
    }),
    ribbon: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      bind: (el, { store }) => {
        let prior = ""
        const draw = () => {
          const s = store.get()
          if (s.ready) ribbons(el as HTMLCanvasElement, s)
        }
        const observer = new ResizeObserver(draw)
        observer.observe(el)
        const release = store.subscribe(() => {
          const s = store.get()
          const next = s.left.id + s.right.id + s.start
          if (next !== prior) draw()
          prior = next
        })
        return () => { observer.disconnect(); release() }
      },
    }),
    dial: slot({
      role: "slider",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"],
      attrs: (s) => ({
        tabindex: "0",
        "aria-label": "Meeting time",
        "aria-description": "Use the arrow keys for 15 minutes, Page Up or Page Down for an hour. Each band traces daylight in its city.",
        "aria-valuemin": "0",
        "aria-valuemax": String((s.span - 1) * 15),
        "aria-valuenow": String(Math.round(s.position) * 15),
        "aria-valuetext": describe(s).label,
      }),
      bind: (el, { store }) => {
        const animate = motion
        if (!animate) return
        let stop: (() => void) | undefined
        let held = false
        let scale = 1
        let target = store.get().position / (store.get().span - 1)
        let position = target
        const place = () => {
          el.style.setProperty("--dd-hand", `${position * 100}%`)
          el.style.setProperty("--dd-size", String(scale))
        }
        place()
        const release = store.subscribe(() => {
          const s = store.get()
          const to = s.position / (s.span - 1)
          if (held === s.dragging && to === target) return
          target = to
          if (s.dragging) {
            // Picking up the sun animates only its size. Time remains one-to-one.
            position = target
            place()
            if (held) return
          }
          held = s.dragging
          stop?.()
          const start = position
          const initial = scale
          stop = animate(el, held ? 220 : 340, (p) => {
            if (!held) position = start + (target - start) * clamp(p)
            scale = initial + ((held ? 1.16 : 1) - initial) * p
            place()
          }, { ease: held ? "pop" : "house" })
        })
        return () => { release(); stop?.() }
      },
      on: {
        pointerdown: (event, { api, el }) => { if (el) api.drag(event as PointerEvent, el, false) },
        keydown: (event, { api }) => api.keydown(event as KeyboardEvent),
      },
    }),
    picker: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (s, { key }) => ({
        "aria-label": key === "left" ? "First city" : key === "right" ? "Second city" : "Meeting duration in minutes",
        "aria-expanded": key !== "duration" ? String(s.choosing === key) : undefined,
      }),
      bind: (el, { store, key }) => {
        const field = el as HTMLSelectElement
        // Keep the native select available for platform pickers and form tools.
        // Its options never need to be diffed while the dial is moving.
        if (key !== "duration") {
          field.replaceChildren(...regions.map((region) => {
            const group = field.ownerDocument.createElement("optgroup")
            group.label = region.label
            for (const city of region.cities) {
              const option = field.ownerDocument.createElement("option")
              option.value = city.id
              option.textContent = city.name
              group.append(option)
            }
            return group
          }))
        }
        const sync = () => {
          const s = store.get()
          const value = key === "left" ? s.left.id : key === "right" ? s.right.id : String(s.minutes)
          if (field.value !== value) field.value = value
        }
        queueMicrotask(sync)
        return store.subscribe(sync)
      },
      on: {
        mousedown: (event, { api, key }) => {
          if ((event as MouseEvent).button === 0) api.open(key, event)
        },
        click: (event, { api, key }) => api.open(key, event),
        keydown: (event, { api, key }) => {
          const e = event as KeyboardEvent
          if (e.altKey || e.metaKey || e.ctrlKey) return
          if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) api.open(key, e)
        },
        change: (event, { api, key }) => {
          const value = (event.target as HTMLSelectElement).value
          if (key === "duration") api.setDuration(Number(value))
          else api.setCity(key, value)
        },
      },
    }),
    panel: slot({
      present: (s) => Boolean(s.choosing),
      on: {
        focusout: (event, { api, el }) => {
          if (!el?.contains((event as FocusEvent).relatedTarget as Node | null)) api.close(false)
        },
        keydown: (event, { api }) => {
          if ((event as KeyboardEvent).key === "Escape") api.close()
        },
      },
    }),
    query: slot({
      attrs: (s, { id, api }) => ({
        type: "text", inputmode: "search", role: "combobox", placeholder: "City, country or time zone",
        "aria-label": s.choosing === "left" ? "Search for the first city" : "Search for the second city",
        "aria-expanded": "true", "aria-autocomplete": "list", "aria-controls": `${id}-cities`,
        "aria-activedescendant": api.listbox.activeId(s),
        autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "done",
      }),
      bind: (el) => {
        queueMicrotask(() => { if (el.isConnected) el.focus({ preventScroll: true }) })
      },
      on: {
        input: (event, { api }) => api.search((event.target as HTMLInputElement).value),
        keydown: (event, { api }) => api.navigate(event as KeyboardEvent),
      },
    }),
    dismiss: slot({
      attrs: () => ({ type: "button", "aria-label": "Close city search" }),
      press: ({ api }) => api.close(),
    }),
    results: slot({
      attrs: (_, { id }) => ({ role: "listbox", id: `${id}-cities`, "aria-label": "Cities" }),
    }),
    choice: slot<{ value: string }>({
      props: { value: "key" },
      role: "option",
      focus: "active-descendant",
      attrs: (s, part) => ({
        ...part.api.listbox.attrs(s, part),
        "aria-selected": String(s.choosing && s[s.choosing].id === part.key),
      }),
      press: ({ api, key }) => api.pick(key),
      on: {
        pointerdown: (event) => event.preventDefault(),
        pointermove: (event, { api, key }) => {
          if ((event as PointerEvent).pointerType === "mouse") api.listbox.highlight(key, { event })
        },
      },
      bind: (el, part) => part.api.listbox.bind(el, part),
    }),
    date: slot({
      attrs: (s) => ({ type: "date", "aria-label": `Meeting date in ${s.left.name}` }),
      bind: (el, { store }) => {
        const field = el as HTMLInputElement
        const sync = () => {
          const { left, start } = store.get()
          const date = local(start, left).date
          if (field.value !== date) field.value = date
        }
        sync()
        return store.subscribe(sync)
      },
      on: { change: (event, { api }) => api.setDate((event.target as HTMLInputElement).value) },
    }),
    save: slot({
      attrs: () => ({ type: "button", "aria-live": "polite", title: "Download a calendar event (.ics)" }),
      press: ({ api }) => api.save(),
    }),
  }),
  agent: { actions: ["choose", "setDate", "setCity", "setDuration", "save"] },
})
