import type { Conditions } from '../../sim/view.ts'
import type { Weather } from '../../sim/world/weather.ts'

/** "Night, half moon up" */
export function describeLight(conditions: Conditions): string {
  const level = { day: 'Day', night: 'Night', twilight: 'Twilight' }[conditions.light]
  if (conditions.light === 'day') return level
  const fraction = conditions.moonFraction
  const phase = fraction < 0.05 ? 'new moon' : fraction < 0.35 ? 'crescent moon' : fraction < 0.65 ? 'half moon' : fraction < 0.95 ? 'gibbous moon' : 'full moon'
  return `${level}, ${phase} ${conditions.moonUp ? 'up' : 'down'}`
}

/** "Overcast, rain" */
export function describeWeather(weather: Weather): string {
  const sky = weather.cloud < 0.2 ? 'Clear' : weather.cloud < 0.5 ? 'Scattered cloud' : weather.cloud < 0.85 ? 'Broken cloud' : 'Overcast'
  if (weather.typhoon !== undefined) return `Typhoon, ${weather.windKnots} knots`
  return weather.fog ? `${sky}, fog` : weather.rain ? `${sky}, rain` : sky
}
