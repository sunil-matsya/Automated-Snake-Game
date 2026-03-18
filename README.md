# Automated Snake Game

This is a Snake game that plays entirely by itself using deterministic pathfinding algorithms, built with vanilla HTML, CSS, and JavaScript.

## Tech Stack
- HTML5 (Canvas)
- CSS3
- JavaScript (ES6)

No external libraries or AI tools were used for the core game logic or pathfinding.

## Algorithm & Strategy
The automatic player uses a combination of **Breadth-First Search (BFS)** and **Survival Fallbacks**.

1. **Path to Food**: The snake continually looks for the shortest path to the food using BFS.
2. **Safety Check**: Before taking the discovered path, the snake checks if it will be trapped after eating the food. It does this by simulating the entire path and checking if a valid path still exists from the simulated head to the simulated tail.
3. **Survival Mode**: If the path to the food is unsafe or no path exists, the snake ignores the food and tries to survive by:
   - Finding the longest available path that eventually leads to its own tail (guaranteeing survival as the tail moves away).
   - If it cannot reach its tail, it picks the neighboring cell that offers the largest amount of reachable free space (using a bounded free-space heuristic).

## Limitations and Tradeoffs
- **Tight Spaces**: Since the algorithm heavily relies on evaluating safety *after* eating food and treats the moving body as static during path generation, it may sometimes enter tight spaces without realizing it will be trapped until it's too late. A more advanced approach (like A* with dynamic body tracking or Hamiltonian cycles) would avoid these traps better.
- **Cycle Strategy**: The current approach seeks out food aggressively. It does not employ a Hamiltonian cycle guaranteed survival pattern, meaning it might eventually lose if it traps itself in a situation the heuristics couldn't foresee.
- **Heuristic Depth**: The `countFreeSpace` function is limited to evaluate only standard spaces for performance reasons rather than doing full depth searches. 

## How to Run
Just open `index.html` in your browser. No build steps or servers are required.
You can use the simulation speed slider to watch the pathfinding logic in fast forward or slow motion.
