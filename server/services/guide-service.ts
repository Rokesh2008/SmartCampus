import type { Location } from "@shared/schema";
import type {
  GuideRequest,
  GuideResponse,
  RouteProfile,
} from "@shared/smart-campus";

// The guide translates short campus questions into routing and map actions.

function matchLocationByName(query: string, locations: Location[]) {
  const normalized = query.toLowerCase();
  return locations.filter((location) => normalized.includes(location.name.toLowerCase()));
}

function guessProfile(query: string): RouteProfile | undefined {
  if (/crowd|quiet/.test(query)) return "least_crowded";
  if (/wheelchair|accessible/.test(query)) return "accessible";
  if (/shade|hot|sun/.test(query)) return "shaded";
  if (/emergency|evacuate|exit/.test(query)) return "emergency";
  if (/fast|quick|soonest/.test(query)) return "fastest";
  return undefined;
}

export function answerCampusGuide(
  request: GuideRequest,
  locations: Location[],
): GuideResponse {
  const query = request.message.trim().toLowerCase();
  const matched = matchLocationByName(query, locations);
  const profile = guessProfile(query);

  if (/where is/.test(query) && matched[0]) {
    return {
      answer: `${matched[0].name} is highlighted on the live campus map so you can inspect it and start navigation.`,
      speak: `${matched[0].name} is highlighted on the campus map.`,
      highlightedLocationIds: [matched[0].id],
      routeIntent: {
        endId: matched[0].id,
        profile,
      },
    };
  }

  if ((/how do i go|navigate|route|take me/.test(query) || matched.length > 0) && matched[0]) {
    return {
      answer: `Route support is ready for ${matched[0].name}. Pick a start point or keep your current origin to generate the best route profile.`,
      speak: `Route support ready for ${matched[0].name}.`,
      highlightedLocationIds: [matched[0].id],
      routeIntent: {
        startId: request.startId,
        endId: matched[0].id,
        profile,
        assistanceMode: /visual|blind|impaired/.test(query) ? "visual" : /wheelchair/.test(query) ? "wheelchair" : "standard",
      },
    };
  }

  if (/canteen|food/.test(query)) {
    return {
      answer: "Open the smart canteen panel to compare crowd levels, wait times, and live menu availability before you start walking.",
      speak: "Smart canteen insights are ready in the side panel.",
      highlightedLocationIds: [],
    };
  }

  if (/emergency|evacuate|exit/.test(query)) {
    return {
      answer: "Emergency mode prioritizes the safest fast exit and nearby response points. Turn on Emergency Route to guide users to exits, medical, and security resources.",
      speak: "Emergency route mode is ready.",
      highlightedLocationIds: [],
      routeIntent: {
        startId: request.startId,
        endId: request.endId,
        profile: "emergency",
      },
    };
  }

  return {
    answer: "Ask for a building, route preference, canteen status, accessibility route, or emergency exit to update the map and guidance.",
    speak: "Ask for any building, route preference, or emergency guidance.",
    highlightedLocationIds: [],
  };
}
