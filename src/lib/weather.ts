/**
 * BMKG weather codes, per the standard mapping:
 *  0 Cerah · 1–2 Cerah Berawan · 3–4 Berawan · 5/10/45 Kabut/Asap
 *  60/61/63/80 Hujan · 95/97 Hujan Petir
 *
 * Only the icon *name* is resolved here; components own the actual imports so
 * the icon set can be tree-shaken.
 */
export type WeatherIconName =
  | 'Sun'
  | 'Moon'
  | 'CloudSun'
  | 'CloudMoon'
  | 'Cloud'
  | 'CloudRain'
  | 'CloudLightning'
  | 'CloudFog'

export function getWeatherIconComponent(code: number, isNight = false): WeatherIconName {
  switch (code) {
    case 0:
      return isNight ? 'Moon' : 'Sun'
    case 1:
    case 2:
      return isNight ? 'CloudMoon' : 'CloudSun'
    case 3:
    case 4:
      return 'Cloud'
    case 5:
    case 10:
    case 45:
      return 'CloudFog'
    case 60:
    case 61:
    case 63:
    case 80:
      return 'CloudRain'
    case 95:
    case 97:
      return 'CloudLightning'
    default:
      return isNight ? 'Moon' : 'Sun'
  }
}

export function formatWeatherTime(localDatetimeStr: string): string {
  // input format: "2026-08-13 13:00:00"
  const timePart = localDatetimeStr.split(' ')[1]
  if (timePart) {
    const [hours, minutes] = timePart.split(':')
    return `${hours}.${minutes}`
  }
  return ''
}

export function isNightTime(localDatetimeStr: string): boolean {
  const timePart = localDatetimeStr.split(' ')[1]
  if (timePart) {
    const hours = parseInt(timePart.split(':')[0], 10)
    return hours < 6 || hours >= 18
  }
  return false
}
