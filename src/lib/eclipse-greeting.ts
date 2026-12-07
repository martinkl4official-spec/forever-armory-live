/** Time-of-day greeting for the Home command center — local clock only. */
export function eclipseGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 5) return "Late watch";
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  if (hour < 21) return "Evening";
  return "Night watch";
}
