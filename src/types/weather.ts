export interface BMKGCuaca {
  utc_datetime: string
  local_datetime: string
  t: number
  weather: number
  weather_desc: string
  hu: number
  ws: number
}

export interface BMKGResponse {
  data?: Array<{
    cuaca?: BMKGCuaca[][]
  }>
}

export interface WeatherData {
  temperature: number
  weatherCode: number
  weatherDescription: string
  humidity: number
  windSpeed: number
  updatedAt: string
}
