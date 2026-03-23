/**
 * Maps equipment category strings to silhouette type keys
 * used by EquipmentViewer component.
 */
export function mapCategoryToType(category: string): string {
  const lower = category.toLowerCase();

  if (lower.includes("tank") || lower.includes("mbt") || lower.includes("ifv") || lower.includes("apc") || lower.includes("armored"))
    return "tank";
  if (lower.includes("fighter") || lower.includes("multirole") || lower.includes("bomber") || lower.includes("strike"))
    return "fighter";
  if (lower.includes("destroyer") || lower.includes("frigate") || lower.includes("carrier") || lower.includes("corvette") || lower.includes("cruiser") || lower.includes("patrol"))
    return "ship";
  if (lower.includes("submarine") || lower.includes("ssn") || lower.includes("ssbn"))
    return "submarine";
  if (lower.includes("helicopter") || lower.includes("helo") || lower.includes("rotary"))
    return "helicopter";
  if (lower.includes("missile") || lower.includes("rocket") || lower.includes("icbm") || lower.includes("cruise"))
    return "missile";
  if (lower.includes("air defense") || lower.includes("sam") || lower.includes("anti-air") || lower.includes("anti air") || lower.includes("s-400") || lower.includes("patriot"))
    return "air_defense";
  if (lower.includes("drone") || lower.includes("uav") || lower.includes("ucav"))
    return "fighter"; // drones look like small jets
  if (lower.includes("transport") || lower.includes("cargo") || lower.includes("tanker") || lower.includes("awacs"))
    return "fighter"; // large aircraft silhouette
  if (lower.includes("artillery") || lower.includes("howitzer") || lower.includes("mortar") || lower.includes("mlrs"))
    return "air_defense"; // launcher-like silhouette

  return "default";
}
