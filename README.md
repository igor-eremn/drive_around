# drive_around

A 3D city traffic simulation for visualizing pathfinding algorithms — a Go backend runs
the authoritative tick-based simulation, a React + Three.js frontend renders it.

- **[DOCUMENTATION.md](DOCUMENTATION.md)** — architecture, world model, WebSocket
  protocol, rendering details, development history.
- **[ROADMAP.md](ROADMAP.md)** — staged plan: destinations & pathfinding (BFS/DFS/
  Dijkstra/A*), per-car algorithm selection, traffic lights, emergency vehicles,
  congestion-aware routing, city generation.

## Quick start

```bash
git clone --recurse-submodules <repo-url>

cd backend && go run .            # ws://localhost:8080/ws
cd frontend && npm install && npm run dev   # http://localhost:5173
```
