import { Location, Path } from "@shared/schema";

interface GraphEdge {
  target: number;
  weight: number;
}

export function buildAdjacencyList(paths: Path[]): Map<number, GraphEdge[]> {
  const graph = new Map<number, GraphEdge[]>();
  
  paths.forEach(p => {
    // Assuming bidirectional paths for the campus
    if (!graph.has(p.sourceId)) graph.set(p.sourceId, []);
    if (!graph.has(p.targetId)) graph.set(p.targetId, []);
    
    graph.get(p.sourceId)!.push({ target: p.targetId, weight: p.distance });
    graph.get(p.targetId)!.push({ target: p.sourceId, weight: p.distance });
  });
  
  return graph;
}

export function findShortestPath(
  locations: Location[], 
  paths: Path[], 
  startId: number, 
  endId: number
): { path: Location[], distance: number } | null {
  
  const graph = buildAdjacencyList(paths);
  const distances = new Map<number, number>();
  const previous = new Map<number, number | null>();
  const unvisited = new Set<number>();
  
  locations.forEach(loc => {
    distances.set(loc.id, Infinity);
    previous.set(loc.id, null);
    unvisited.add(loc.id);
  });
  
  distances.set(startId, 0);
  
  while (unvisited.size > 0) {
    let currNode: number | null = null;
    let minDistance = Infinity;
    
    // Find unvisited node with smallest distance
    unvisited.forEach(node => {
      const d = distances.get(node)!;
      if (d < minDistance) {
        minDistance = d;
        currNode = node;
      }
    });
    
    if (currNode === null || minDistance === Infinity) break;
    if (currNode === endId) break; // Found destination
    
    unvisited.delete(currNode);
    
    const neighbors = graph.get(currNode) || [];
    for (const neighbor of neighbors) {
      if (!unvisited.has(neighbor.target)) continue;
      
      const newDist = distances.get(currNode)! + neighbor.weight;
      if (newDist < distances.get(neighbor.target)!) {
        distances.set(neighbor.target, newDist);
        previous.set(neighbor.target, currNode);
      }
    }
  }
  
  if (distances.get(endId) === Infinity) return null; // No path found
  
  // Reconstruct path
  const pathIds: number[] = [];
  let curr: number | null = endId;
  while (curr !== null) {
    pathIds.unshift(curr);
    curr = previous.get(curr)!;
  }
  
  const locationMap = new Map(locations.map(l => [l.id, l]));
  const resultPath = pathIds.map(id => locationMap.get(id)!).filter(Boolean);
  
  return {
    path: resultPath,
    distance: distances.get(endId)!
  };
}
